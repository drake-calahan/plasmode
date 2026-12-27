mkdir -p out; node --test tests/ecran-allocations.test.mjs 2>&1 | grep -vE "^    (duration|type)" | tail -80
