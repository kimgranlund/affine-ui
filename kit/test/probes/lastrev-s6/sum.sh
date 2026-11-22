#!/bin/zsh
# usage: sum.sh <outfile>
f=$1
echo "total pass: $(grep -c '^pass  ' $f)  FAIL: $(grep -c '^FAIL  ' $f)  skip: $(grep -c '^skip' $f)"
for e in chromium firefox webkit; do echo "  $e: pass $(grep -c "^pass  $e: " $f)  FAIL $(grep -c "^FAIL  $e: " $f)"; done
echo "  static pass: $(grep '^pass  ' $f | grep -vc -E '^pass  (chromium|firefox|webkit): ')"
grep -n -A1 '^FAIL  \|^skip' $f | cut -c1-400
echo "--- tail"; tail -6 $f | cut -c1-400
