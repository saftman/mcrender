#ifndef AppVersion
  #error AppVersion is required.
#endif
#ifndef PayloadDir
  #error PayloadDir is required.
#endif

[Setup]
AppId={{1D402912-F8B7-4ABB-BC9D-77B90934D58C}
AppName=RealTM Render Studio
AppVersion={#AppVersion}
AppPublisher=RealTM Render Studio
DefaultDirName={localappdata}\Programs\RealTM Render Studio
DefaultGroupName=RealTM Render Studio
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
SetupArchitecture=x64
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputBaseFilename=RealTM-Render-Studio-{#AppVersion}-Windows-x64-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
SetupIconFile=realtm.ico
ShowLanguageDialog=yes
UninstallDisplayIcon={app}\realtm.ico
RestartApplications=no

[Languages]
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Excludes: "dist\setup-language.txt"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "lang-de.txt"; DestDir: "{app}\dist"; DestName: "setup-language.txt"; Languages: de; Flags: ignoreversion
Source: "lang-en.txt"; DestDir: "{app}\dist"; DestName: "setup-language.txt"; Languages: en; Flags: ignoreversion
Source: "realtm.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\RealTM Render Studio"; Filename: "{app}\RealTM Render Studio.exe"; WorkingDir: "{app}"; IconFilename: "{app}\realtm.ico"
Name: "{autodesktop}\RealTM Render Studio"; Filename: "{app}\RealTM Render Studio.exe"; WorkingDir: "{app}"; IconFilename: "{app}\realtm.ico"; Tasks: desktopicon
