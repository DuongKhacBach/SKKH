---
name: git-vercel-deploy
description: Phát hành production
---
- Kiểm tra .gitignore.
- Chạy lần lượt npm run lint, npm run build, git push origin main, vercel --prod --yes. Dừng chuỗi khi lỗi.
