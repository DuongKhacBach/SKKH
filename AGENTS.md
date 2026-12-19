# Tín hiệu lặn
- Next.js App Router, TypeScript strict, Tailwind CSS, Fuse.js, Framer Motion, @google/genai gemini-2.5-flash.
- src/data/signals.json có 63 mục T01–T35, D01–D13, A01–A10, X01–X05. Loại bỏ Khảo sát & Thử nghiệm.
- Không commit .env.local. Chỉ tạo .env.example chứa GEMINI_API_KEY=.
- npm run lint và npm run build phải thành công trước git push origin main và vercel --prod --yes.
