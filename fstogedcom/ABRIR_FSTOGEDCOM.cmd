@echo off
setlocal EnableExtensions DisableDelayedExpansion
title FStoGEDCOM - Ferramenta externa ao NTA
echo.
echo FStoGEDCOM / GetMyAncestors - projeto externo, GPL-3.0 ou posterior.
echo Este assistente instala o pacote oficial do PyPI em um ambiente isolado.
echo Nao recebe sua senha. A autenticacao pertence ao programa externo.
echo Nao marque "Save Password". NTA nao verificou o login real nem a autorizacao
echo do aplicativo externo junto ao FamilySearch.
echo.
choice /C SN /N /M "Deseja instalar ou abrir o programa externo? [S/N] "
if errorlevel 2 exit /b 0
set "BASE=%LOCALAPPDATA%\NTA\FStoGEDCOM"
set "VENV=%BASE%\venv-1.2.0"
set "VIRTUAL=%VENV%\Scripts\python.exe"
if not exist "%BASE%" (
  mkdir "%BASE%" || goto :error
)
if exist "%VIRTUAL%" goto :check
py -3.12 -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 (
  py -3.12 -m venv "%VENV%" || goto :error
  goto :check
)
py -3 -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 (
  py -3 -m venv "%VENV%" || goto :error
  goto :check
)
python -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 (
  python -m venv "%VENV%" || goto :error
  goto :check
)
echo Python 3.10 ou superior nao encontrado. Recomendado: Python 3.12.
echo Instale pelo site oficial (inclua Tcl/Tk e pip), feche esta janela e abra novamente.
choice /C SN /N /M "Abrir site oficial do Python? [S/N] "
if not errorlevel 2 start "" "https://www.python.org/downloads/windows/"
pause
exit /b 1
:check
"%VIRTUAL%" -c "import tkinter; import sys; assert sys.version_info >= (3,10)" || goto :error
"%VIRTUAL%" -c "from importlib.metadata import version; assert version('getmyancestors') == '1.2.0'" >nul 2>&1
if errorlevel 1 (
  echo Instalando GetMyAncestors 1.2.0 a partir do PyPI...
  "%VIRTUAL%" -m pip --isolated install --index-url https://pypi.org/simple "getmyancestors==1.2.0" || goto :error
)
"%VIRTUAL%" -m pip check || goto :error
echo.
echo Ao salvar o GEDCOM, escolha uma pasta particular fora de qualquer area publica.
echo Nao use "Save Password" e nao compartilhe arquivos download.log.
"%VIRTUAL%" "%~dp0abrir_fstogedcom.py" || goto :error
exit /b 0
:error
echo.
echo Nao foi possivel abrir FStoGEDCOM. Confira Python, Tcl/Tk e sua internet.
echo O NTA e o Linhara continuam funcionando offline.
pause
exit /b 1
