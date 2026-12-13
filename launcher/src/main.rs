#![windows_subsystem = "windows"]
use std::{
    env, fs,
    io::{Read, Write},
    net::{Ipv4Addr, SocketAddr, TcpStream},
    os::windows::{ffi::OsStringExt, process::CommandExt},
    path::PathBuf,
    process::{Command, ExitCode, Stdio},
    thread::sleep,
    time::{Duration, Instant},
};

#[link(name = "shell32")]
extern "system" {
    fn ShellExecuteW(hwnd: usize, verb: usize, file: *const u16, params: usize, dir: usize, show: i32) -> isize;
    fn SHGetFolderPathW(hwnd: usize, folder: i32, token: usize, flags: u32, path: *mut u16) -> i32;
}
#[link(name = "user32")]
extern "system" {
    fn MessageBoxW(hwnd: usize, text: *const u16, title: *const u16, style: u32) -> i32;
}
fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(Some(0)).collect()
}

fn browser_root(folder: i32) -> Option<PathBuf> {
    let mut buffer = [0u16; 260];
    // Ask Windows for the existing folder without creating it.
    if unsafe { SHGetFolderPathW(0, folder, 0, 0, buffer.as_mut_ptr()) } != 0 {
        return None;
    }
    let len = buffer.iter().position(|&c| c == 0)?;
    let path = PathBuf::from(std::ffi::OsString::from_wide(&buffer[..len]));
    path.is_absolute().then_some(path)
}

fn open_studio(url: &str) -> bool {
    const PROGRAM_FILES: i32 = 0x26;
    const PROGRAM_FILES_X86: i32 = 0x2a;
    const LOCAL_APP_DATA: i32 = 0x1c;
    // Never search PATH or the directory containing the unpacked Studio.
    for root in [PROGRAM_FILES, PROGRAM_FILES_X86, LOCAL_APP_DATA]
        .into_iter().filter_map(browser_root)
    {
        for browser in ["Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"] {
            let exe = root.join(browser);
            let Some(dir) = exe.parent() else { continue };
            if exe.is_file() && Command::new(&exe)
                .current_dir(dir)
                .arg(format!("--app={url}"))
                .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null())
                .spawn().is_ok()
            {
                return true;
            }
        }
    }
    unsafe { ShellExecuteW(0, 0, wide(url).as_ptr(), 0, 0, 1) > 32 }
}

fn fetch(addr: SocketAddr) -> Option<Vec<u8>> {
    let timeout = Duration::from_millis(450);
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, timeout) else { return None };
    if stream.set_read_timeout(Some(timeout)).is_err()
        || stream.set_write_timeout(Some(timeout)).is_err()
        || write!(stream, "GET / HTTP/1.1\r\nHost: {addr}\r\nConnection: close\r\n\r\n").is_err()
    {
        return None;
    }
    let mut response = Vec::new();
    stream.take(65536).read_to_end(&mut response).is_ok().then_some(response)
}

fn body(response: &[u8]) -> Option<&[u8]> {
    let split = response.windows(4).position(|window| window == b"\r\n\r\n")?;
    Some(&response[split + 4..])
}

fn contains(haystack: &[u8], needle: &[u8]) -> bool {
    !needle.is_empty() && haystack.windows(needle.len()).any(|window| window == needle)
}

fn running(addr: SocketAddr, html: &[u8]) -> bool {
    fetch(addr)
        .filter(|response| response.starts_with(b"HTTP/1.1 200 "))
        .and_then(|response| body(&response).map(|page| page == html))
        .unwrap_or(false)
}

fn other_studio(addr: SocketAddr) -> bool {
    fetch(addr)
        .filter(|response| response.starts_with(b"HTTP/1.1 200 "))
        .and_then(|response| body(&response).map(|page| contains(page, b"RealTM Render Studio")))
        .unwrap_or(false)
}

fn occupied(addr: SocketAddr) -> bool {
    TcpStream::connect_timeout(&addr, Duration::from_millis(300)).is_ok()
}

fn launch(check: bool) -> Result<(), String> {
    let exe = env::current_exe().map_err(|e| e.to_string())?;
    let root = exe.parent().ok_or("Installationsordner fehlt.")?;
    let html = fs::read(root.join("dist/index.html")).map_err(|_| "Bitte das gesamte ZIP entpacken. dist/index.html fehlt.")?;
    let port = env::var("REALTM_PORT").unwrap_or_else(|_| "47832".into())
        .parse::<u16>().ok().filter(|n| *n != 0).ok_or("Ungültiger lokaler Port.")?;
    let last_port = port.saturating_add(9);
    let mut failures = Vec::new();
    for candidate in port..=last_port {
        let addr = SocketAddr::from((Ipv4Addr::LOCALHOST, candidate));
        let url = format!("http://{addr}/");
        if running(addr, &html) {
            if !check && !open_studio(&url) {
                return Err(format!("Studio läuft. Bitte im Browser öffnen\n{url}"));
            }
            return Ok(());
        }
        // An older Studio version or another local service keeps this port.
        // Leave it alone and try the next one instead of failing to bind.
        if other_studio(addr) || occupied(addr) {
            failures.push(format!("{candidate} belegt"));
            continue;
        }
        let mut child = match Command::new(root.join("runtime/node.exe"))
            .arg("server.mjs").current_dir(root).env("REALTM_PORT", candidate.to_string())
            .env_remove("NODE_OPTIONS").env_remove("NODE_PATH")
            .creation_flags(0x08000000)
            .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null())
            .spawn()
        {
            Ok(child) => child,
            Err(error) => {
                failures.push(format!("{candidate}: {error}"));
                continue;
            }
        };
        let deadline = Instant::now() + Duration::from_secs(10);
        while !running(addr, &html) {
            if Instant::now() >= deadline || matches!(child.try_wait(), Ok(Some(_))) {
                let _ = child.kill();
                let _ = child.wait();
                failures.push(format!("{candidate} Start fehlgeschlagen"));
                break;
            }
            sleep(Duration::from_millis(100));
        }
        if !running(addr, &html) {
            continue;
        }
        if check {
            child.kill().map_err(|e| e.to_string())?;
            child.wait().map_err(|e| e.to_string())?;
        } else if !open_studio(&url) {
            return Err(format!("Studio läuft. Bitte im Browser öffnen\n{url}"));
        }
        return Ok(());
    }
    Err(format!(
        "Studio konnte auf keinem freien Port zwischen {port} und {last_port} starten ({}). Bitte eine ältere laufende Studio-Version beenden und das vollständige ZIP entpacken.",
        failures.join(", ")
    ))
}

fn main() -> ExitCode {
    let check = env::args_os().nth(1).is_some_and(|a| a == "--check");
    match launch(check) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            if !check {
                unsafe { MessageBoxW(0, wide(&message).as_ptr(), wide("RealTM Render Studio").as_ptr(), 16); }
            }
            ExitCode::FAILURE
        }
    }
}
