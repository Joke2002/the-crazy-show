# Интернетке чыгаруу

## Render (эң оңой)

1. Долбоорду GitHub'га жүктө (`node_modules`, `data`, `out`, `dist` кирбейт, `.gitignore` бар).
2. Render → **New → Blueprint** → репозиторийди танда. `render.yaml` веб-кызматты өзү түзөт (акысыз план, Франкфурт).
3. Дарек QR кодго автоматтык түрдө кирет.

Билип кой:
- Акысыз план колдонулбаганда уктайт. Шоудан 2 мүнөт мурун бетти ачып кой.
- `DATABASE_URL` жок болсо, камтылган база иштейт (`npm run db:migrate` build учурунда түзөт, `npm run start:small` 300 МБ чамасына батат). Бирок сервер уктап ойгонгондо өткөн шоулар, суроо топтомдору, жетишкендиктер **өчөт**. Керектүүсүн CSV кылып жүктөп ал.
- Баары сакталсын десең, PostgreSQL ачып, анын дарегин `DATABASE_URL` өзгөрмөсүнө жаз.
- **Бир гана instance** болсун: бөлмөлөр процесстин эсинде.

## Railway же өз сервериң

Build: `npm ci --include=dev && npm run build`. Start: `npm start`. Өзгөрмөлөр: `DATABASE_URL`, `TRUST_PROXY=1`, `PUBLIC_URL`. Nginx болсо, WebSocket upgrade'ди өткөр.

## Интерфейс Vercel'де, сервер башка жерде

Vercel: `NEXT_PUBLIC_SERVER_URL=https://server...`, build `npx next build`, output `out`. Серверде: `CORS_ORIGIN=https://сайтың.vercel.app` жана `PUBLIC_URL=https://сервериң` (QR серверге алып барат, ал да ошол эле бетти берет).
