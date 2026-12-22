// Standard 604-page Mushaf start pages for Surahs 1..114
export const SURAH_START_PAGE: number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208,
  221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404,
  411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
  477, 483, 489, 496, 499, 502, 507, 511, 515, 518,
  520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
  551, 553, 554, 556, 558, 560, 562, 564, 566, 568,
  570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
  586, 587, 587, 589, 590, 591, 591, 592, 593, 594,
  595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
  600, 600, 601, 601, 601, 602, 602, 602, 603, 603,
  603, 604, 604, 604,
];

export function getSurahPageRange(surahNumber: number): {
  startPage: number;
  endPage: number;
} {
  const idx = Math.max(0, Math.min(113, surahNumber - 1));
  const startPage = SURAH_START_PAGE[idx];
  const endPage = idx < 113 ? SURAH_START_PAGE[idx + 1] : 604;
  return { startPage, endPage: Math.max(startPage, endPage) };
}

export function getPageIndicesForSurahs(surahNumbers: number[]): number[] {
  const pageSet = new Set<number>();
  for (const num of surahNumbers) {
    if (num >= 1 && num <= 114) {
      const { startPage, endPage } = getSurahPageRange(num);
      for (let p = startPage; p <= endPage; p++) {
        pageSet.add(p - 1); // 0-indexed for pdf-lib
      }
    }
  }
  return Array.from(pageSet).sort((a, b) => a - b);
}
