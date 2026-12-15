@echo off
setlocal
for /f "usebackq tokens=*" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VS=%%i"
if not defined VS exit /b 1
call "%VS%\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64
if errorlevel 1 exit /b 1
set "SDK=%~dp0src-tauri\target\sdk\c"
if exist "%SDK%\um\x64\kernel32.lib" (
  set "LIB=%SDK%\um\x64;%SDK%\ucrt\x64;%LIB%"
  set "INCLUDE=%SDK%\Include\10.0.26100.0\um;%SDK%\Include\10.0.26100.0\shared;%SDK%\Include\10.0.26100.0\ucrt;%INCLUDE%"
  set "PATH=%SDK%\bin\10.0.26100.0\x64;%PATH%"
  set "RC=%SDK%\bin\10.0.26100.0\x64\rc.exe"
)
call npm run package
exit /b %errorlevel%

