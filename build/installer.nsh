!include nsDialogs.nsh

!define WIDGET_RUN_KEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define WIDGET_RUN_NAME "FortniteWidget"

!macro customInit
  ReadRegStr $0 HKCU "${WIDGET_RUN_KEY}" "${WIDGET_RUN_NAME}"
  StrCpy $StartupChoice ${BST_UNCHECKED}
  ${If} $0 != ""
    StrCpy $StartupChoice ${BST_CHECKED}
  ${EndIf}
!macroend

!macro customPageAfterChangeDir
  Var StartupCheckbox
  Var StartupChoice
  Page custom StartupOptions StartupOptionsLeave

  Function StartupOptions
    !insertmacro MUI_HEADER_TEXT "Startup options" "Choose when Fortnite Widget opens."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateCheckbox} 0 12u 100% 14u "Launch Fortnite Widget when I sign in to Windows"
    Pop $StartupCheckbox
    ${NSD_SetState} $StartupCheckbox $StartupChoice
    nsDialogs::Show
  FunctionEnd

  Function StartupOptionsLeave
    ${NSD_GetState} $StartupCheckbox $StartupChoice
  FunctionEnd
!macroend

!macro customInstall
  ${If} $StartupChoice == ${BST_CHECKED}
    WriteRegStr HKCU "${WIDGET_RUN_KEY}" "${WIDGET_RUN_NAME}" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  ${Else}
    DeleteRegValue HKCU "${WIDGET_RUN_KEY}" "${WIDGET_RUN_NAME}"
  ${EndIf}
!macroend

!macro customUnInstall
  ${IfNot} ${isUpdated}
    DeleteRegValue HKCU "${WIDGET_RUN_KEY}" "${WIDGET_RUN_NAME}"
  ${EndIf}
!macroend
