[CmdletBinding()]
param(
    [Parameter(Mandatory)][string] $Exe,
    [Parameter(Mandatory)][string] $Icon
)

$ErrorActionPreference = 'Stop'
$Exe = (Resolve-Path -LiteralPath $Exe).Path
$Icon = (Resolve-Path -LiteralPath $Icon).Path
$bytes = [IO.File]::ReadAllBytes($Icon)
if ($bytes.Length -lt 22 -or
    [BitConverter]::ToUInt16($bytes, 0) -ne 0 -or
    [BitConverter]::ToUInt16($bytes, 2) -ne 1) {
    throw 'The icon must be a Windows .ico file.'
}
$count = [BitConverter]::ToUInt16($bytes, 4)
if ($count -lt 1 -or $count -gt 64 -or $bytes.Length -lt 6 + 16 * $count) {
    throw 'The icon directory is invalid.'
}

if (-not ('RealTMIconWriter' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class RealTMIconWriter
{
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr BeginUpdateResource(string fileName, bool deleteExistingResources);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool UpdateResource(IntPtr update, IntPtr type, IntPtr name, ushort language, byte[] data, uint size);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool EndUpdateResource(IntPtr update, bool discard);

    public static void Write(string file, byte[][] images, byte[] group)
    {
        IntPtr update = BeginUpdateResource(file, false);
        if (update == IntPtr.Zero) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        try
        {
            for (int index = 0; index < images.Length; index++)
            {
                if (!UpdateResource(update, (IntPtr)3, (IntPtr)(index + 1), 0, images[index], (uint)images[index].Length))
                    throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            }
            if (!UpdateResource(update, (IntPtr)14, (IntPtr)1, 0, group, (uint)group.Length))
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        }
        catch
        {
            EndUpdateResource(update, true);
            throw;
        }
        if (!EndUpdateResource(update, false))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
    }
}
'@
}

$images = New-Object 'System.Collections.Generic.List[byte[]]'
$group = New-Object 'System.Collections.Generic.List[byte]'
$group.AddRange([byte[]](0, 0, 1, 0, [byte]($count -band 0xFF), [byte](($count -shr 8) -band 0xFF)))
for ($index = 0; $index -lt $count; $index++) {
    $offset = 6 + 16 * $index
    $size = [BitConverter]::ToUInt32($bytes, $offset + 8)
    $start = [BitConverter]::ToUInt32($bytes, $offset + 12)
    if ($size -lt 1 -or $start + $size -gt $bytes.Length) {
        throw "Icon image $index is outside the file."
    }
    $image = New-Object byte[] $size
    [Array]::Copy($bytes, $start, $image, 0, $size)
    $images.Add($image)
    $group.AddRange([byte[]](
        $bytes[$offset], $bytes[$offset + 1], $bytes[$offset + 2], $bytes[$offset + 3],
        $bytes[$offset + 4], $bytes[$offset + 5],
        $bytes[$offset + 6], $bytes[$offset + 7],
        $bytes[$offset + 8], $bytes[$offset + 9], $bytes[$offset + 10], $bytes[$offset + 11],
        [byte](($index + 1) -band 0xFF), [byte](($index + 1) -shr 8)
    ))
}

[RealTMIconWriter]::Write($Exe, $images.ToArray(), $group.ToArray())
Write-Output "Icon written: $Exe"
