/**
 * Real Google reviews of Diamond Dental Group (Roseville), copied word for word from the practice's own Google Business
 * Profile through TTR OS (TTR-6238, TTR-5413). Five stars only; nothing is reworded or invented. The cards show them
 * and are never marked up (no Review or Rating structured data). Add newer ones here the same way.
 */
export type GoogleReview = { name: string; rating: number; date: string; quote: string };

export const googleReviews: GoogleReview[] = [
  { name: "Elsy Cofield", rating: 5, date: "2026-12-29", quote: "I've been visiting Diamond Dental Groups in Roseville for several years and have consistently appreciated the care I've received. Dr. Nikpour is knowledgeable and professional, particularly when it comes to implant treatment. My Invisalign journey has also been progressing well, and I'm already noticing positive changes. Routine cleanings are handled efficiently and comfortably, making each visit a pleasant experience. I'm grateful for the team's friendly approach and attentive care." },
  { name: "Susan Gould", rating: 5, date: "2026-12-16", quote: "Visiting Diamond Dental Group was a pleasant experience. The staff were friendly and welcoming, and the dentist took time to explain the treatment clearly. I appreciated the good communication and felt comfortable throughout my appointment." },
  { name: "Md Jalal", rating: 5, date: "2026-12-14", quote: "I got veneers at Diamond Dental Group in Roseville, and I’m really happy with how they turned out. Dr. Nikpour paid great attention to detail, and my smile looks natural and brighter than before. I feel much more confident and glad I went with them." },
  { name: "Kristi White", rating: 5, date: "2026-12-12", quote: "Diamond Dental Group in Roseville made my root canal experience much smoother than I expected. Dr. Nikpour was gentle and made sure I felt comfortable throughout the procedure. He also took the time to explain each step, which really helped ease my nerves. I went in feeling anxious but left feeling relieved. The pain is gone, and the entire staff was friendly, caring, and welcoming. I truly appreciate the care I received." },
  { name: "Hakimullah Naqshband", rating: 5, date: "2026-11-14", quote: "Dr Akram Nikpour is the best . She is really knowledgeable and caring . Practice is modern and up to date. I strongly recommend this nice and clean practice ." },
  { name: "Brett Martinez", rating: 5, date: "2026-08-24", quote: "Fantastic dentist in Roseville. Dr. Nikpour made my implant process easy, and I’m thrilled with the results. My Invisalign treatment and cleanings have been just as great." },
];
