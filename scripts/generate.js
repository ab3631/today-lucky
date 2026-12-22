import { randomInt } from "node:crypto";

const required = ["GEMINI_API_KEY", "GEMINI_MODEL", "GEMINI_PROMPT", "GITHUB_TOKEN", "GITHUB_REPOSITORY"];
for (const key of required) {
  if (!process.env[key]?.trim()) throw new Error(`환경 변수 ${key}가 설정되지 않았습니다.`);
}
const { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_PROMPT, GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;

function koreaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

function drawNumbers() {
  const values = Array.from({ length: 45 }, (_, i) => i + 1);
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values.slice(0, 6).sort((a, b) => a - b);
}

async function getFortune(date) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text:
        `오늘은 ${date}입니다. 한국어로 재미있고 긍정적인 오늘의 운세를 작성해 주세요. 건강, 금전, 연애, 일/학업 운세와 오늘의 조언을 포함하고 확정적인 의학·금융 조언은 피하세요.\n추가 요청: ${GEMINI_PROMPT}`
      }] }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 1200 },
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`Gemini API 오류 ${response.status}: ${JSON.stringify(data.error ?? data)}`);
  const fortune = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? "").join("").trim();
  if (!fortune) throw new Error("Gemini 응답에 운세 내용이 없습니다.");
  return fortune;
}

async function publishIssue(date, fortune, numbers) {
  const [owner, repo] = GITHUB_REPOSITORY.split("/");
  if (!owner || !repo) throw new Error("GITHUB_REPOSITORY 값이 올바르지 않습니다.");
  const title = `🔮 오늘의 운세와 행운의 로또 번호 (${date})`;
  const body = [
    `# 🔮 ${date} 오늘의 운세`, "", fortune, "",
    "## 🎱 오늘의 행운의 로또 번호", "", `**${numbers.join(" · ")}**`, "",
    "> 번호는 1~45 중 중복 없이 무작위 추첨했습니다. 운세와 번호는 재미를 위한 콘텐츠이며 당첨을 보장하지 않습니다.",
    "", "---", "GitHub Actions에서 자동 생성되었습니다.",
  ].join("\n");
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title, body }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`Issue 생성 오류 ${response.status}: ${JSON.stringify(data)}`);
  return data;
}

const date = koreaDate();
const fortune = await getFortune(date);
const numbers = drawNumbers();
const issue = await publishIssue(date, fortune, numbers);
const summary = [`# 오늘의 운세 (${date})`, "", fortune, "", "## 로또 번호", "", numbers.join(" · "), "", `[생성된 Issue](${issue.html_url})`].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFile } = await import("node:fs/promises");
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}
console.log(`Issue 생성 완료: ${issue.html_url}`);
