<# : batch portion
@REM ----------------------------------------------------------------------------
@REM Licensed to the Apache Software Foundation (ASF) under one
@REM or more contributor license agreements.  See the NOTICE file
@REM distributed with this work for additional information
@REM regarding copyright ownership.  The ASF licenses this file
@REM to you under the Apache License, Version 2.0 (the
@REM "License"); you may not use this file except in compliance
@REM with the License.  You may obtain a copy of the License at
@REM
@REM    http://www.apache.org/licenses/LICENSE-2.0
@REM
@REM Unless required by applicable law or agreed to in writing,
@REM software distributed under the License is distributed on an
@REM "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
@REM KIND, either express or implied.  See the License for the
@REM specific language governing permissions and limitations
@REM under the License.
@REM ----------------------------------------------------------------------------

@REM ----------------------------------------------------------------------------
@REM Apache Maven Wrapper startup batch script, version 3.3.2
@REM ----------------------------------------------------------------------------

@IF "%__MVNW_CMD__%"=="" set __MVNW_CMD__=%~dpnx0
@IF "%MVNW_VERBOSE%"=="" set MVNW_VERBOSE=false

@set __MVNW_ARG0__=%~f0
@set __MVNW_REPOURL__=https://repo.maven.apache.org/maven2
@set __MVNW_WRAPPER_DIR__=%~dp0.mvn\wrapper

@setlocal EnableDelayedExpansion
@set __MVNW_PROPS__=%__MVNW_WRAPPER_DIR__%\maven-wrapper.properties
@if not exist "%__MVNW_PROPS__%" (
  echo Cannot find %__MVNW_PROPS__% 1>&2
  exit /b 1
)

@for /f "usebackq tokens=1,2 delims==" %%A in ("%__MVNW_PROPS__%") do @(
  if "%%A"=="distributionUrl" set __MVNW_DIST_URL__=%%B
)

@if "%__MVNW_DIST_URL__%"=="" (
  echo distributionUrl is not set in %__MVNW_PROPS__% 1>&2
  exit /b 1
)

@set "__MVNW_TMP__=%TEMP%\mvnw_path_%RANDOM%_%RANDOM%.tmp"
@powershell -NoProfile -ExecutionPolicy Bypass -Command "& { $ErrorActionPreference = 'Stop'; $distUrl = '%__MVNW_DIST_URL__%'; $m2Home = if ($env:MAVEN_USER_HOME) { $env:MAVEN_USER_HOME } else { Join-Path $env:USERPROFILE '.m2' }; $wrapperDists = Join-Path $m2Home 'wrapper\dists'; $distName = ([System.IO.Path]::GetFileNameWithoutExtension($distUrl)); $sha = [System.BitConverter]::ToString(([System.Security.Cryptography.SHA256]::Create()).ComputeHash([System.Text.Encoding]::UTF8.GetBytes($distUrl))).Replace('-', '').ToLower().Substring(0, 8); $targetRoot = Join-Path $wrapperDists ($distName + '-' + $sha); $mvnCmd = Get-ChildItem -Path $targetRoot -Filter 'mvn.cmd' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1; if (-not $mvnCmd) { New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null; $zipPath = Join-Path $targetRoot 'maven-dist.zip'; Write-Host ('Downloading ' + $distUrl); [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile($distUrl, $zipPath); Expand-Archive -Path $zipPath -DestinationPath $targetRoot -Force; Remove-Item $zipPath -Force; $mvnCmd = Get-ChildItem -Path $targetRoot -Filter 'mvn.cmd' -Recurse | Select-Object -First 1; }; Write-Output ('MVN_CMD=' + $mvnCmd.FullName) }" > "%__MVNW_TMP__%"
@for /f "usebackq tokens=1* delims==" %%A in ("%__MVNW_TMP__%") do @(
  if "%%A"=="MVN_CMD" set "__MVNW_EXEC__=%%B"
)
@del /q "%__MVNW_TMP__%" 2>nul

@if not exist "%__MVNW_EXEC__%" (
  echo Failed to provision Apache Maven distribution via wrapper. 1>&2
  exit /b 1
)

@endlocal & call "%__MVNW_EXEC__%" %*
@exit /b %ERRORLEVEL%
