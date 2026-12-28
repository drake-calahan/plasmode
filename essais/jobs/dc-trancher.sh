mkdir -p out av; git fetch -q --depth 1 origin 78603683af228c96cbbe69a3d0fadc1b9bb05ac5 && git archive 78603683af228c96cbbe69a3d0fadc1b9bb05ac5 | tar -x -C av
seq 501 520 | xargs -P 4 -I{} bash -c 'node tools/sondes/deux-controles-260.mjs --avant av --plans trancher --graines {} > out/l-{}.txt'
cat out/l-*.txt > out/c-r4-deux-trancher.jsonl; node tools/sondes/deux-controles-260.mjs --resumer out/c-r4-deux-trancher.jsonl
