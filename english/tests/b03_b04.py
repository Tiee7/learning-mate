"""Verify the B03 first delivery and pending B04 packet. No private files required by default."""
import argparse
import csv
import hashlib
import math
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import compile_course


def check_report(source=None):
    report = (ROOT / "audit/B03-LISTENING.md").read_text()
    rows = re.findall(
        r"^\|(EN\d+)\|(\d)\|([0-9,]+)\|([\d.]+)\|([\d.]+)–([\d.]+)\|([\d.]+)\|(PASS|FAIL)\|$",
        report, re.M)
    targets = {"EN011": [3], "EN012": [3, 5], "EN013": [3], "EN014": [5], "EN015": [3]}
    assert [(r[0], int(r[1])) for r in rows] == [
        (key, i+1) for key, gaps in targets.items() for i in range(len(gaps))]
    assert [r[0] for r in rows if r[-1] == "PASS"] == ["EN013"]
    repair = re.findall(r"^\|(EN\d+)\|(\d\d):(\d\d\.\d+)–(\d\d):(\d\d\.\d+)\|", report, re.M)
    assert [r[0] for r in repair] == [key for key in targets if key != "EN013"]
    hashes = re.findall(r"^([a-f0-9]{64})  ((?:EN\d+|notes)\.(?:md|mp3))$", report, re.M)
    assert len(hashes) == len(set(h for h, f in hashes)) == 11
    assert {f for h, f in hashes} == {"notes.md"} | {key+ext for key in targets for ext in [".mp3", ".md"]}
    if source:
        notes = (source / "notes.md").read_text()
        for sha, name in hashes:
            assert hashlib.sha256((source / name).read_bytes()).hexdigest() == sha, name
            if name.endswith(".mp3"):
                assert sha in notes
    for key, minima in targets.items():
        questions = [row for row in rows if row[0] == key]
        assert len({row[2:4] for row in questions}) == 1
        size, seconds = questions[0][2:4]
        expected = []
        last = 0
        for limit, row in zip(minima, questions):
            start, end, gap = map(float, row[4:7])
            assert last < start < end < float(seconds)
            assert gap >= limit and abs(end-start-gap) < .002
            expected.extend([start, end, gap])
            last = end
        if key == "EN013":
            frames = [math.ceil(x*24) for x in expected[:2]]
            assert frames == [1647, 1719] and all(f"第 {v} 帧" in report for v in frames)
        else:
            _, mm, ss, mm2, ss2 = next(r for r in repair if r[0] == key)
            a, b = 60*int(mm)+float(ss), 60*int(mm2)+float(ss2)
            assert 0 <= a < b <= float(seconds)
            assert all(b <= float(row[4]) or a >= float(row[5]) for row in questions)
        if source:
            track = source / (key+".mp3")
            assert track.stat().st_size == int(size.replace(",", ""))
            decoded = subprocess.run(
                ["ffmpeg", "-hide_banner", "-xerror", "-i", track, "-af", "silencedetect=n=-55dB:d=1.4",
                 "-f", "s16le", "-"], capture_output=True, check=True)
            measured = re.findall(r"silence_(?:start|end|duration): ([\d.]+)", decoded.stderr.decode())
            assert len(measured) == len(expected)
            assert all(abs(float(real)-ref) < .001 for real, ref in zip(measured, expected))
            assert abs(len(decoded.stdout)/48000-float(seconds)) < .001
    print("PASS B03 5 tracks, 6 pauses, 4 repair ranges, EN013 answer frame, 11 fingerprints",
          "(measured)" if source else "(ledger only)")


def check_packet():
    packet = (ROOT / "briefs/B04-HANDOFF.md").read_text()
    assert all(s in packet for s in ["B03 五课全部复听通过后", "@oral-script-anti-hedge", "Gemini TTS", "无 BGM"])
    sections = re.split(r"^## EN", packet, flags=re.M)[1:]
    with (ROOT / "audit/legacy24/by-course.csv").open() as f:
        refs = {r[0]: r[9] for r in csv.reader(f) if len(r) > 9}
    course = compile_course()
    unit = course[3]
    assert unit["id"] == "B04" and len(sections) == len(unit["lessons"]) == len(unit["levels"]) == 5
    chain = course[2]["lessons"][-1:] + unit["lessons"] + course[4]["lessons"][:1]
    assert all(a["next"] == b["ask"] for a, b in zip(chain, chain[1:]))
    for card, lesson, q in zip(sections, unit["lessons"], unit["levels"]):
        key = lesson["id"]
        assert ("EN"+card).startswith(key+" · "+lesson["title"])
        options = "".join("「"+q["options"][i]+"」" for i in q["displayOrder"])
        for token in [*lesson["requires"], lesson["ask"], lesson["example"], lesson["next"],
                      q["prompt"], options, "答案 **"+q["options"][q["answer"]]+"**"]:
            assert token in card, (key, token)
        assert card.index(lesson["ask"]) < card.index("原创新题") < card.index("下课问题") < card.index(lesson["next"])
        gaps = re.findall(r"净留白至少 (\d+) 秒", card)
        assert gaps == {"EN018": ["3", "5"], "EN019": ["5"]}.get(key, ["3"])
        for source in refs[key].split(" / "):
            assert source in card if source != "—" else "旧稿无直接段" in card
    listening = sections[2].split("第二项听辨")[1].split("下课问题")[0]
    for name, hobby, pronoun, number, digits in [("Leo","drawing","His","thirteen",13),
                                                 ("May","swimming","Her","thirty",30)]:
        prompt = f"{name} likes {hobby}. {pronoun} badge number is {number}."
        answer = f"{name} — {hobby} — {digits}"
        assert listening.index(prompt) < listening.index("净留白至少 5 秒") < listening.index(answer)
    assert "首次听及等待时不显示" in listening
    print("PASS B04 5 lesson cards, answer text and option order, 6 pauses, 2 guests, references and previews")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, help="B03 first delivery, private short names")
    check_report(parser.parse_args().source)
    check_packet()
