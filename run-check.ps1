param($Verbose=$false)
$ErrorActionPreference = 'Stop'
cd 'C:\Users\danie\OneDrive\Documents\Calendario\calendario-adviento'
'Running tsc --noEmit...'
& 'C:\Users\danie\AppData\Local\fnm_multi\installs\v26.13.1.0\bin\tsc.exe' --noEmit
if ($?) { 'TypeScript check: PASS' } else { 'TypeScript check: FAIL' }