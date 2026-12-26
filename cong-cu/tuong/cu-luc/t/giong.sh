# Cắt lặng hai đầu (giữ chỗ nghỉ bên trong), cân về -18.5 LUFS, chặn đỉnh -1.5 dB. giong.sh <vào> <ra> 
set -e; T='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03'; W=$(mktemp -d)
ffmpeg -y -v error -i "$1" -af "$T,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.10,areverse" -ac 1 -ar 44100 $W/a.wav
I(){ ffmpeg -hide_banner -i $1 -af ebur128 -f null - 2>&1|grep -A8 Summary|grep '  I:'|grep -oE '\-[0-9.]+'; }
G=0; for k in 1 2 3; do ffmpeg -y -v error -i $W/a.wav -af "volume=${G}dB,aresample=176400,alimiter=limit=0.8:attack=3:release=60:level=false,aresample=44100,afade=t=in:d=0.01" $W/b.wav; L=$(I $W/b.wav); G=$(python3 -c "print(round($G+(-18.5-($L)),2))"); done
ffmpeg -y -v error -i $W/b.wav -c:a libmp3lame -b:a 128k -map_metadata -1 "$2"; echo "$2 I=$(I "$2") gain=$G $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$2")s"
