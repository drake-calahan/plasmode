mkdir -p out av; git fetch -q --depth 1 origin 78603683af228c96cbbe69a3d0fadc1b9bb05ac5 && git archive 78603683af228c96cbbe69a3d0fadc1b9bb05ac5 | tar -x -C av
seq 501 520 | xargs -P 4 -I{} bash -c "(cd av && node tools/sondes/doigt-236.mjs --plans trancher --graines {} --ecarts 0,8) > out/l-{}.txt"
cat out/l-*.txt > out/c-r2-av-doigt-236-trancher.jsonl; node tools/sondes/doigt-236.mjs --resumer out/c-r2-av-doigt-236-trancher.jsonl
