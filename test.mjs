import test from "node:test";
import assert from "node:assert/strict";

import {
  SUBJECTS, LESSONS, QUESTIONS, FLASHCARDS, FORMULAS, ELEMENTS, CONSTANTS, BADGES,
} from "./js/data.js";
import {
  solveQuadratic, molarMass, convertUnit, leitnerNext, xpLevel,
  gregorianToJalali, formatJalali, streakDays, shuffle,
} from "./js/tools.js";

test("content counts meet the flagship bar", () => {
  assert.equal(SUBJECTS.length, 5);
  assert.equal(LESSONS.length, 40, `lessons: ${LESSONS.length}`);
  assert.equal(QUESTIONS.length, 250, `questions: ${QUESTIONS.length}`);
  assert.equal(FLASHCARDS.length, 160, `flashcards: ${FLASHCARDS.length}`);
  assert.equal(FORMULAS.length, 70, `formulas: ${FORMULAS.length}`);
  assert.equal(ELEMENTS.length, 118, `elements: ${ELEMENTS.length}`);
  assert.equal(CONSTANTS.length, 20);
  assert.ok(BADGES.length >= 8);
  const expectedLessons = { math: 9, physics: 9, chemistry: 8, biology: 7, geology: 7 };
  for (const subject of SUBJECTS) {
    assert.equal(LESSONS.filter((l) => l.subject === subject.id).length, expectedLessons[subject.id], subject.id);
    assert.equal(QUESTIONS.filter((q) => q.subject === subject.id).length, 50, subject.id);
    assert.equal(FLASHCARDS.filter((c) => c.subject === subject.id).length, 32, subject.id);
    assert.equal(FORMULAS.filter((f) => f.subject === subject.id).length, 14, subject.id);
  }
  // توزیع شاخص پاسخ درست تقریباً متوازن است
  const dist = [0, 1, 2, 3].map((i) => QUESTIONS.filter((q) => q.answer === i).length);
  assert.ok(Math.max(...dist) - Math.min(...dist) <= 2, `answer distribution: ${dist}`);
});

test("ids are unique and references are valid", () => {
  const subjectIds = new Set(SUBJECTS.map((s) => s.id));
  for (const collection of [LESSONS, QUESTIONS, FLASHCARDS, FORMULAS, BADGES]) {
    const ids = collection.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length, "duplicate id");
  }
  const allIds = [...LESSONS, ...QUESTIONS, ...FLASHCARDS, ...FORMULAS].map((item) => item.id);
  assert.equal(new Set(allIds).size, allIds.length, "duplicate id across collections");
  for (const item of [...LESSONS, ...QUESTIONS, ...FLASHCARDS, ...FORMULAS]) {
    assert.ok(subjectIds.has(item.subject), `unknown subject ${item.subject}`);
  }
});

test("every quiz question is well formed", () => {
  const seen = new Set();
  for (const q of QUESTIONS) {
    assert.equal(q.options.length, 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, q.id);
    assert.ok(q.question.trim() && q.explanation.trim(), q.id);
    assert.equal(new Set(q.options).size, 4, `duplicate options in ${q.id}`);
    assert.ok(!seen.has(q.question), `duplicate question ${q.id}`);
    seen.add(q.question);
  }
});

test("lessons and flashcards have real content", () => {
  for (const lesson of LESSONS) {
    assert.ok(lesson.title && lesson.summary && lesson.formula, lesson.id);
    assert.ok(lesson.points.length >= 4, lesson.id);
    assert.ok(lesson.example.steps.length >= 3, lesson.id);
  }
  for (const card of FLASHCARDS) {
    assert.ok(card.front.trim() && card.back.trim(), card.id);
  }
});

test("periodic table data is sequential and sane", () => {
  assert.equal(ELEMENTS.length, 118);
  const symbols = new Set();
  ELEMENTS.forEach((element, index) => {
    assert.equal(element.n, index + 1);
    assert.ok(element.symbol && element.name && element.mass > 0);
    assert.ok(!symbols.has(element.symbol), `duplicate symbol ${element.symbol}`);
    symbols.add(element.symbol);
    // عناصر بلوک f (به‌جز La و Ac) گروه ندارند
    if (element.group === null) {
      assert.ok(["لانتانید", "اکتینید"].includes(element.category), element.symbol);
    } else {
      assert.ok(element.group >= 1 && element.group <= 18, element.symbol);
    }
    assert.ok(element.period >= 1 && element.period <= 7);
  });
  assert.equal(ELEMENTS[0].symbol, "H");
  assert.equal(ELEMENTS[7].symbol, "O");
  assert.equal(ELEMENTS[25].symbol, "Fe");
  assert.equal(ELEMENTS[78].symbol, "Au");
  assert.equal(ELEMENTS[91].symbol, "U");
  assert.equal(ELEMENTS[117].symbol, "Og");
});

test("quadratic solver", () => {
  const two = solveQuadratic(2, 3, -5);
  assert.equal(two.type, "two");
  assert.deepEqual([...two.roots].sort((x, y) => x - y), [-2.5, 1]);
  assert.equal(solveQuadratic(1, 2, 1).type, "double");
  assert.equal(solveQuadratic(1, 0, 1).type, "complex");
  assert.deepEqual(solveQuadratic(0, 2, -4).roots, [2]);
});

test("molar mass", () => {
  assert.ok(Math.abs(molarMass("H2SO4").total - 98.072) < 0.01);
  assert.ok(Math.abs(molarMass("Ca(OH)2").total - 74.092) < 0.01);
  assert.equal(molarMass("H2O").pretty, "H₂O");
  // عناصر سنگین جدول کامل هم کار می‌کنند
  assert.ok(Math.abs(molarMass("Au").total - 196.97) < 0.01);
  assert.ok(Math.abs(molarMass("UO2").total - 270.03) < 0.01);
  assert.ok(Math.abs(molarMass("C6H12O6").total - 180.156) < 0.01);
  assert.throws(() => molarMass("Xx2"));
});

test("unit converter", () => {
  assert.equal(convertUnit(1, "km", "m"), 1000);
  assert.equal(convertUnit(100, "c", "f"), 212);
  assert.equal(convertUnit(36, "km/h", "m/s"), 10);
  assert.throws(() => convertUnit(1, "km", "kg"));
});

test("leitner scheduling", () => {
  const now = 1_700_000_000_000;
  assert.equal(leitnerNext(1, true, now).box, 2);
  assert.equal(leitnerNext(5, true, now).box, 5);
  assert.equal(leitnerNext(4, false, now).box, 1);
  assert.ok(leitnerNext(2, true, now).due > now);
});

test("xp levels and streaks", () => {
  assert.equal(xpLevel(0).level, 1);
  assert.ok(xpLevel(500).level > xpLevel(100).level);
  const today = new Date();
  const key = (d) => d.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 86400000);
  assert.equal(streakDays([key(today), key(yesterday)], today), 2);
  assert.equal(streakDays([], today), 0);
});

test("jalali conversion", () => {
  assert.deepEqual(gregorianToJalali(2024, 3, 20), [1403, 1, 1]);
  assert.deepEqual(gregorianToJalali(2025, 3, 21), [1404, 1, 1]);
  assert.deepEqual(gregorianToJalali(1979, 2, 11), [1357, 11, 22]);
  assert.match(formatJalali(new Date(2024, 2, 20)), /فروردین/);
});

test("shuffle does not mutate", () => {
  const input = [1, 2, 3, 4, 5];
  const output = shuffle(input, () => 0.5);
  assert.deepEqual(input, [1, 2, 3, 4, 5]);
  assert.deepEqual([...output].sort(), input);
});
