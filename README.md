This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Menjalankan dengan Docker

1. Pastikan Docker Desktop atau Docker Engine sudah berjalan.
2. Bangun dan jalankan layanan: `docker compose up --build`. Gunakan flag `-d` bila ingin berjalan di background.
3. Aplikasi dapat diakses di [http://localhost:3000](http://localhost:3000). Database Postgres tersedia di port `5433`.
4. Lihat log aplikasi dengan `docker compose logs -f app`.
5. Hentikan layanan memakai `docker compose down`. Tambahkan `-v` jika ingin menghapus volume database.

Saat kontainer aplikasi di-start, migrasi Prisma akan dijalankan otomatis. Untuk menjalankan seed data secara manual gunakan `docker compose run --rm app npx prisma db seed`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
