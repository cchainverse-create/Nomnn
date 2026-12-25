# Vercel дээр байршуулах заавар

Сайт Vercel (сервер), Firebase (нэвтрэлт ба өгөгдлийн сан), Cloudinary (зураг ба аудио) гэсэн гурван үйлчилгээний үнэгүй багцаар ажиллана.

## 1. Firebase

1. **Аюулгүй байдлын дүрэм (заавал):** Realtime Database → Rules хэсэгт [`database.rules.json`](./database.rules.json) файлын агуулгыг бүтнээр нь хуулж тавиад **Publish** дарна. Үүнийг хийгээгүй үед захиалагчдын нэр, утас, хаягийг хэн ч унших боломжтой.
2. Authentication → Sign-in method → **Email/Password**-ийг идэвхжүүлнэ.
3. Project settings → Service accounts → **Generate new private key** дарж JSON файл татна.

## 2. Код байршуулах

1. Кодоо GitHub-ийн **private** repository-д оруулна. `.env.local` болон `*firebase-adminsdk*.json` файлыг `.gitignore` хасдаг.
2. [vercel.com](https://vercel.com) → **Add New → Project** → repository-гоо сонгоно. Next.js-ийг автоматаар таньдаг тул build тохиргоо өөрчлөхгүй.
3. **Environment Variables** хэсэгт дараахыг нэмнэ:

| Нэр | Утга |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_*` (8 ширхэг) | `.env.local` дахь утгууд |
| `CLOUDINARY_URL` | `.env.local` дахь утга |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | 1.3-т татсан JSON файлын **бүх агуулга** |
| `NEXT_PUBLIC_SITE_URL` | `https://таны-домэйн.mn` |

`GOOGLE_APPLICATION_CREDENTIALS`-ийг Vercel дээр нэмэхгүй. Тэр нь зөвхөн өөрийн компьютерт хэрэглэгдэнэ.

4. **Deploy** дарна. `https://<төсөл>.vercel.app/api/health/firebase` хаяг `{"status":"ok"}` гэж хариулбал холболт зөв байна.

## 3. Анхны админ

Deploy хийсэн даруйдаа `/admin/login` → **Анхны админаар бүртгүүлэх** хэсгээр бүртгүүлнэ. Эхэлж бүртгүүлсэн хүн админ болдог тул үүнийг хойшлуулж болохгүй. Дараагийн админуудыг **Тохиргоо → Админ эрхүүд** хэсгээс нэмнэ.

Дараа нь дараах дарааллаар бөглөнө:

1. **Тохиргоо:** дэлгүүрийн мэдээлэл, хүргэлтийн төлбөр, данс, төлбөрийн QR зураг.
2. **Мэдээлэл:** зохиогч, ангилал.
3. **Ном удирдах** болон **Аудио ном:** номуудаа нэмнэ.

### QPay автомат төлбөр

QPay-тэй merchant гэрээ хийсний дараа өгсөн 3 утгыг Environment Variables (локалд `.env.local`) хэсэгт нэмээд дахин deploy хийнэ:

| Нэр | Утга |
| --- | --- |
| `QPAY_CLIENT_ID` | QPay-ээс өгсөн client id |
| `QPAY_CLIENT_SECRET` | QPay-ээс өгсөн client secret |
| `QPAY_INVOICE_CODE` | QPay-ээс өгсөн invoice code |

`NEXT_PUBLIC_SITE_URL` нь сайтын жинхэнэ хаяг байх ёстой: QPay төлбөр орсныг тэр хаяг руу мэдэгдэнэ. Туршихдаа `QPAY_BASE_URL=https://merchant-sandbox.qpay.mn` нэмнэ. Эдгээр утга байхгүй бол **Тохиргоо** дахь QR зураг, данс харагдана.

## 4. Домэйн холбох

1. Vercel → Project → Settings → **Domains** → домэйноо нэмнэ.
2. Vercel-ийн харуулсан DNS бичлэгүүдийг домэйн авсан газрынхаа DNS удирдлагад яг хэвээр нь оруулна. Ихэвчлэн үндсэн домэйнд `A`, `www`-д `CNAME` бичлэг байдаг.
3. Firebase → Authentication → Settings → **Authorized domains** хэсэгт домэйноо нэмнэ.
4. `NEXT_PUBLIC_SITE_URL`-ийг домэйнтойгоо тааруулаад дахин deploy хийнэ.

## Үнэгүй багцын анхаарах зүйл

- Vercel-ийн үнэгүй Hobby багц арилжааны бус хэрэглээнд зориулагдсан. Борлуулалт эхлэхээс өмнө [нөхцөлийг](https://vercel.com/docs/limits/fair-use-guidelines) шалгаж, шаардлагатай бол Pro багц руу шилжинэ.
- Аудио файл бүр 100 MB хүртэл байна. Урт номыг 64 kbps mono MP3 болговол ойролцоогоор 3.5 цаг багтана.
- QPay холбоогүй үед төлбөрийг админ дансны хуулгаа шалгаж гараар баталгаажуулна.
