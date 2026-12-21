# L-349: result

The named-file line now holds a `yml` or `yaml` name like any other extension, with no directory required. The build-loop skill names `.github/workflows/check.yml` in full. Static check green. Red: with `chek.yml` in the skill, a snapshot copy FAILs "missing: chek.yml".
