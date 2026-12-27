mkdir -p out
seq 4511 4535 | xargs -P 4 -I{} bash -c "node tools/sondes/retrait-257.mjs --plan vivres --retire rien --graines {} > out/r-{}.txt"; cat out/r-*.txt > out/c-r1-rien-2.jsonl; node tools/sondes/retrait-257.mjs --resumer out/c-r1-rien-2.jsonl
