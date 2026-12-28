mkdir -p out av; git fetch -q --depth 1 origin c2914b3652cd457f863bd530dc268fc3699482e7 && git archive c2914b3652cd457f863bd530dc268fc3699482e7 | tar -x -C av
node tools/sondes/bon-bras-254.mjs --avant av --lieu carmin --plans - --graines 4482 --ecarts 0,4 > out/c-r2-bon-carmin---4482.jsonl; wc -l out/c-r2-bon-carmin---4482.jsonl
