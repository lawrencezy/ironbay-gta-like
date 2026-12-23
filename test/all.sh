#!/bin/bash
# Run every test script (or the ones named) against dist/index.html; logs go to test/out/<name>.log.
# Usage: test/all.sh [name ...]      exit code 1 when any script fails
cd "$(dirname "$0")" || exit 1
mkdir -p out
names=("$@"); [ ${#names[@]} -eq 0 ] && names=(smoke story missions extras combat combat2 fight gunfeel fun cars life chase touch)
bad=0
for t in "${names[@]}"; do
  s=$SECONDS
  python3 "$t.py" > "out/$t.log" 2>&1; rc=$?
  # a script fails by its exit code, a page error, or a line starting with FAIL
  if [ $rc -ne 0 ] || grep -q "pageerror\|^FAIL" "out/$t.log"; then bad=1; st=FAIL; else st=ok; fi
  printf '%-5s %-9s %3ds  %s\n' "$st" "$t" $((SECONDS-s)) "$(grep -v 'agent-proxy\|^- \|^If a host\|^Allowed\|^Use the Read' "out/$t.log" | tail -1 | cut -c1-110)"
done
exit $bad
