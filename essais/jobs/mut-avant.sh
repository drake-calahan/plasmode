mkdir -p out
joue() { ( mkdir /tmp/copie$1 && git ls-files | tar -c -T - | tar -x -C /tmp/copie$1; shift; n=$1; shift; for x in "$@"; do node tools/sondes/mutations-${x%%:*}.mjs /tmp/copie$n --json --seules=${x##*:} > out/c-mut-avant-${x%%:*}.jsonl 2>>out/mut-$n.err; done ) & }
joue 0 0 t2b18:D9,F6,F7 t2b16:P12,P13,P14,P15,V7 t2b10:D23,D24
joue 1 1 s2c2:V11 t2b13:P10 t2b15:D12,D13 s2e:L13,G4
joue 2 2 t2b4:E35,E42,O12,M1,M7,M8,O10,Z16
joue 3 3 t2b3a:I5,I11,P39,E9,P13,P21 t2b12:U10
wait; cat out/mut-*.err | tail -5
