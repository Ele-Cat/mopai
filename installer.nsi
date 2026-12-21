Unicode true
!define APP_VERSION "0.1.0"
!include "MUI2.nsh"
!include "LogicLib.nsh"
Name "墨排 · MOPAI"
OutFile "release\Mopai-${APP_VERSION}-x64-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Mopai"
RequestExecutionLevel user
Icon "src-tauri\icon.ico"
UninstallIcon "src-tauri\icon.ico"
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\mopai.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\studio.mopai.desktop"
Section
  SetOutPath "$INSTDIR"
  File "src-tauri\target\release\mopai.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\墨排.lnk" "$INSTDIR\mopai.exe"
  CreateShortcut "$DESKTOP\墨排.lnk" "$INSTDIR\mopai.exe"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "墨排 · MOPAI"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\mopai.exe"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  Delete "$SMPROGRAMS\墨排.lnk"
  Delete "$DESKTOP\墨排.lnk"
  Delete "$INSTDIR\mopai.exe"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${REGKEY}"
SectionEnd

