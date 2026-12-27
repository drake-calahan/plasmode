mkdir -p out av; git fetch -q --depth 1 origin 109634f6e970edd2b37f4d0fd1fde5dd5d60fe67 && git archive 109634f6e970edd2b37f4d0fd1fde5dd5d60fe67 | tar -x -C av
node tools/cout-entrelace.mjs --base av --scene grandCorps --essais 15 | tee out/c-r3-grandCorps-1.txt
