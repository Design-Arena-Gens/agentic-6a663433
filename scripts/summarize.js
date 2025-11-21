#!/usr/bin/env node
const { YoutubeTranscript } = require('youtube-transcript');
const { removeStopwords, eng } = require('stopword');

function cleanText(text) {
  return text.replace(/\s+/g, ' ').replace(/\u200B/g, '').trim();
}
function splitSentences(text) {
  return text
    .replace(/([.!?])\s+(?=[A-Z"'])/g, '$1|')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}
function scoreSentences(sentences) {
  const tokenizer = (s) => s.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
  const stop = new Set(eng);
  const termFreq = new Map();
  const sentenceTokens = sentences.map((s) => {
    const tokens = tokenizer(s).filter((t) => !stop.has(t));
    tokens.forEach((t) => termFreq.set(t, (termFreq.get(t) || 0) + 1));
    return tokens;
  });
  const maxFreq = Math.max(1, ...Array.from(termFreq.values()));
  return sentenceTokens.map((tokens, idx) => {
    const lengthNorm = Math.log(1 + (sentences[idx].length / 80));
    const score = tokens.reduce((acc, t) => acc + (termFreq.get(t) || 0) / maxFreq, 0) * (0.8 + 0.2 * lengthNorm);
    return { idx, score };
  });
}
function diversifySelection(sortedByScore, count, minGap = 3) {
  const chosen = [];
  const used = new Set();
  for (const cand of sortedByScore) {
    if (chosen.length >= count) break;
    const i = cand.idx;
    if (used.has(i)) continue;
    if (chosen.some((c) => Math.abs(c - i) < minGap)) continue;
    chosen.push(i);
    used.add(i);
  }
  return chosen.sort((a, b) => a - b);
}
function makeNarrative(sentences) {
  const paras = [];
  const approxParaLen = 600;
  let current = '';
  for (const sentence of sentences) {
    if ((current + ' ' + sentence).length > approxParaLen && current) {
      paras.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) paras.push(current.trim());
  return paras.join('\n\n');
}

async function main() {
  const url = process.argv[2];
  if (!url) {
    console.error('Usage: npm run summarize -- <youtube_url>');
    process.exit(1);
  }
  try {
    const items = await YoutubeTranscript.fetchTranscript(url);
    const text = cleanText(items.map((i) => i.text).join(' '));
    const sentences = splitSentences(text);
    if (sentences.length <= 8) {
      console.log(makeNarrative(sentences));
      return;
    }
    const scored = scoreSentences(sentences).sort((a, b) => b.score - a.score);
    const targetCount = Math.max(6, Math.min(24, Math.floor(sentences.length * 0.2)));
    const chosenIdx = diversifySelection(scored, targetCount, 2);
    const selected = chosenIdx.map((i) => sentences[i]);
    console.log(makeNarrative(selected));
  } catch (e) {
    console.error('Failed to summarize:', e.message || e);
    process.exit(2);
  }
}

main();
