"""Midterm Prep walkthrough: run on Chris's PC (Remote Control).
1) Records Sonia (Azure, en-GB-SoniaNeural, -6%) for clips.json -> clips/*.mp3
2) Calls the live aiMark endpoint with ai_demo.json -> ai_results.json
3) Zips both into wt-media.zip
The Azure key is read from the key file and never printed."""
import json, os, re, sys, time, zipfile, urllib.request, urllib.error
from xml.sax.saxutils import escape
HERE = os.path.dirname(os.path.abspath(__file__))
RATE = "-6%"
KEYFILE = r"C:\Users\Chris\Desktop\26-English-4\Claude-E4-project\azure-speech.txt"
API = "https://script.google.com/macros/s/AKfycbzMjkf-r9gOMga61DUp0kRrxZ1zAOQmR7k2xhbr7VAMRTkaGO3Rds98rcsNNsvwBG1V/exec"

def creds():
    txt = open(KEYFILE, encoding="utf-8-sig").read()
    key = region = None
    for line in txt.splitlines():
        m = re.match(r"\s*(key\s*1|region)\s*[:=]\s*(\S+)", line, re.I)
        if m:
            if m.group(1).lower().startswith("key") and not key: key = m.group(2)
            elif m.group(1).lower() == "region": region = m.group(2)
    return key, (region or "southeastasia")

def tts(text, out, key, region):
    ssml = ("<speak version='1.0' xml:lang='en-GB'><voice name='en-GB-SoniaNeural'>"
            f"<prosody rate='{RATE}'>{escape(text)}</prosody></voice></speak>")
    req = urllib.request.Request(f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
        data=ssml.encode("utf-8"), method="POST", headers={
        "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3", "User-Agent": "wt"})
    for a in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                open(out, "wb").write(r.read()); return True
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(2 + 2 * a); continue
            print("HTTP", e.code, "for", os.path.basename(out)); return False
    return False

def main():
    key, region = creds()
    if not key: print("No key found in key file"); sys.exit(1)
    os.makedirs(os.path.join(HERE, "clips"), exist_ok=True)
    clips = json.load(open(os.path.join(HERE, "clips.json"), encoding="utf-8"))
    ok = 0
    for cid, text in clips:
        out = os.path.join(HERE, "clips", cid + ".mp3")
        if os.path.exists(out) and os.path.getsize(out) > 1000: ok += 1; continue
        if tts(text, out, key, region): ok += 1
    print(f"Sonia clips: {ok}/{len(clips)}")
    res = []
    for d in json.load(open(os.path.join(HERE, "ai_demo.json"), encoding="utf-8")):
        body = json.dumps({"action": "aiMark", "payload": d["payload"]}).encode("utf-8")
        req = urllib.request.Request(API, data=body, method="POST", headers={"Content-Type": "text/plain;charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r: j = json.loads(r.read().decode("utf-8"))
        except Exception as e: j = {"ok": False, "error": str(e)}
        print(d["name"], json.dumps(j, ensure_ascii=False))
        res.append({"name": d["name"], "reply": j})
    json.dump(res, open(os.path.join(HERE, "ai_results.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    with zipfile.ZipFile(os.path.join(HERE, "wt-media.zip"), "w") as z:
        for f in sorted(os.listdir(os.path.join(HERE, "clips"))): z.write(os.path.join(HERE, "clips", f), "clips/" + f)
        z.write(os.path.join(HERE, "ai_results.json"), "ai_results.json")
    print("Wrote wt-media.zip")

if __name__ == "__main__": main()
