'use client'

import Link from 'next/link'
import { PageHeading, StoreFooter, StoreHeader } from '@/components/shared'
import { useMockData } from '@/components/mock-data-provider'
import { formatMnt } from '@/lib/mock-data'

type InformationKind = 'contact' | 'delivery' | 'returns' | 'privacy' | 'terms'

const headings: Record<InformationKind, { title: string; description: string }> = {
  contact: { title: 'Холбоо барих', description: 'Захиалга болон бүтээгдэхүүний талаар бидэнтэй холбогдоорой.' },
  delivery: { title: 'Хүргэлтийн мэдээлэл', description: 'Захиалга хийхийн өмнө хүргэлтийн төлбөр, нөхцөлийг шалгана уу.' },
  returns: { title: 'Буцаалт, солилцоо', description: 'Асуудал гарвал захиалгын дугаартайгаа бидэнд мэдэгдээрэй.' },
  privacy: { title: 'Нууцлалын мэдээлэл', description: 'Захиалга хийхэд оруулсан мэдээллийг хэрхэн ашиглах тухай.' },
  terms: { title: 'Үйлчилгээний нөхцөл', description: 'NOM дэлгүүрээр захиалга хийхэд хамаарах үндсэн мэдээлэл.' },
}

export function StoreInformationPage({ kind }: { kind: InformationKind }) {
  const { data } = useMockData()
  const settings = data.settings
  const heading = headings[kind]

  return <main className="store-page"><StoreHeader/><section className="content-shell">
    <PageHeading title={heading.title} description={heading.description}/>
    <article className="admin-card store-information-card">
      {kind === 'contact' && <>
        <h2>Дэлгүүрийн холбоо барих мэдээлэл</h2>
        <p>Имэйл: <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail || 'Тохируулаагүй'}</a></p>
        <p>Утас: {settings.phone || 'Тохируулаагүй'}</p>
        <p>Хаяг: {settings.address || 'Тохируулаагүй'}</p>
        <p>Асуух зүйлээ <Link href="/account/orders">захиалгын дугаарын хамт</Link> илгээнэ үү.</p>
      </>}
      {kind === 'delivery' && <>
        <h2>Хүргэлтийн төлбөр</h2>
        <p>Хүргэлтийн төлбөр {formatMnt(settings.deliveryFee)}.{settings.freeDeliveryThreshold > 0 && ` Цаасан номын дүн ${formatMnt(settings.freeDeliveryThreshold)}-д хүрвэл хүргэлт үнэгүй.`} Аудио номд хүргэлтийн төлбөр байхгүй.</p>
        <p>Хүргэлтийн хугацаа, бүс болон хаягтай холбоотой асуудлыг захиалга баталгаажсаны дараа {settings.contactEmail || 'дэлгүүрийн имэйл'} хаягаар тодруулна.</p>
        {settings.paymentInstructions && <><h2>Төлбөр</h2><p>{settings.paymentInstructions}</p></>}
      </>}
      {kind === 'returns' && <>
        <h2>Захиалгын асуудал</h2>
        <p>Буруу эсвэл гэмтэлтэй бараа хүлээн авсан бол захиалгын дугаар, асуудлыг тайлбарласан мэдээлэл болон шаардлагатай зурагтайгаар {settings.contactEmail || 'дэлгүүрийн имэйл'} хаягаар холбогдоно уу.</p>
        <p>Буцаалт, солилцооны боломж болон шийдвэрлэх аргыг барааны нөхцөл, захиалгын мэдээллийг шалгасны дараа хэрэглэгчтэй тохирно.</p>
      </>}
      {kind === 'privacy' && <>
        <h2>Цуглуулах мэдээлэл</h2>
        <p>Захиалга бүртгэх үед нэр, утас, имэйл, хүргэлтийн хаяг, захиалсан бараа болон шилжүүлгийн лавлахыг авна.</p>
        <h2>Ашиглалт ба хадгалалт</h2>
        <p>Эдгээр мэдээллийг захиалга боловсруулах, төлбөр шалгах, хүргэлт зохион байгуулах, хэрэглэгчийн хүсэлтэд хариулахад ашиглана. Нэвтрэлтийн мэдээллийг Firebase Authentication, дэлгүүрийн захиалга болон каталогийг Firebase Realtime Database-д хадгална.</p>
        <p>Мэдээлэлтэй холбоотой хүсэлтээ {settings.contactEmail || 'дэлгүүрийн имэйл'} хаягаар илгээнэ үү.</p>
      </>}
      {kind === 'terms' && <>
        <h2>Захиалга ба үнэ</h2>
        <p>Захиалгын нийт дүн нь тухайн үеийн каталогийн үнэ болон хүргэлтийн төлбөрөөр тооцогдоно. Захиалга илгээснээр хүсэлт бүртгэгдэх бөгөөд банкны шилжүүлгийг админ шалгасны дараа төлбөр баталгаажна.</p>
        <h2>Мэдээллийн үнэн зөв байдал</h2>
        <p>Хүргэлтийн нэр, утас, имэйл, хаягаа зөв оруулна уу. Захиалгын талаар асуухдаа захиалгын дугаараа дурдан {settings.contactEmail || 'дэлгүүрийн имэйл'} хаягаар холбогдоно.</p>
        <p>Хүргэлтийн дүн болон дэлгүүрийн холбоо барих мэдээллийг <Link href="/delivery">хүргэлтийн хуудсаас</Link> харна уу.</p>
      </>}
    </article>
  </section><StoreFooter/></main>
}
