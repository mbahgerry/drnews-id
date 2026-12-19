import {PrismaClient, ArticleStatus, UserRole} from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@dataradio.id').toLowerCase()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'GantiPasswordIni123!'
  const adminName = process.env.SEED_ADMIN_NAME || 'Redaksi Dataradio'

  const existingAdmin = await prisma.user.findUnique({where: {email: adminEmail}})
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12)
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: adminName,
        passwordHash,
        role: UserRole.ADMIN,
      },
    })
    console.log(`Admin user dibuat: ${adminEmail}`)
  } else {
    console.log(`Admin user sudah ada: ${adminEmail}`)
  }

  const defaultCategories = [
    {title: 'Daerah', slug: 'daerah', sortOrder: 1, description: 'Berita lokal Kota Depok dan sekitarnya.'},
    {title: 'Nasional', slug: 'nasional', sortOrder: 2, description: 'Berita nasional Indonesia.'},
    {title: 'Dunia', slug: 'dunia', sortOrder: 3, description: 'Berita internasional terkini.'},
    {title: 'Berita', slug: 'berita', sortOrder: 4, description: 'Kabar utama pilihan redaksi.'},
    {title: 'Ekonomi', slug: 'ekonomi', sortOrder: 5, description: 'Ekonomi, bisnis, dan UMKM.'},
    {title: 'Otomotif', slug: 'otomotif', sortOrder: 6, description: 'Berita otomotif dan transportasi.'},
    {title: 'Tren', slug: 'tren', sortOrder: 7, description: 'Isu viral, teknologi, dan gaya hidup.'},
  ]

  for (const cat of defaultCategories) {
    await prisma.category.upsert({
      where: {slug: cat.slug},
      update: {title: cat.title, sortOrder: cat.sortOrder, description: cat.description},
      create: cat,
    })
  }
  console.log(`Kategori disinkronkan: ${defaultCategories.length}`)

  const author = await prisma.author.upsert({
    where: {slug: 'redaksi-dataradio'},
    update: {},
    create: {
      name: 'Redaksi Dataradio',
      slug: 'redaksi-dataradio',
      bio: 'Tim redaksi dataradio.id — menyajikan berita lokal Kota Depok, nasional, dan internasional.',
    },
  })

  const articleCount = await prisma.article.count()
  if (articleCount === 0) {
    const daerah = await prisma.category.findUniqueOrThrow({where: {slug: 'daerah'}})
    const nasional = await prisma.category.findUniqueOrThrow({where: {slug: 'nasional'}})
    const dunia = await prisma.category.findUniqueOrThrow({where: {slug: 'dunia'}})

    const tagDepok = await prisma.tag.upsert({
      where: {slug: 'kota-depok'},
      update: {},
      create: {title: 'Kota Depok', slug: 'kota-depok'},
    })

    const sample = await prisma.article.create({
      data: {
        title: 'Selamat Datang di Portal Baru Dataradio.id (Self-Hosted)',
        slug: 'selamat-datang-di-portal-baru-dataradio-id',
        excerpt:
          'Dataradio.id kini berjalan dengan arsitektur modern Hybrid Modern Newsroom berbasis Next.js, Prisma, dan PostgreSQL di server sendiri.',
        contentHtml:
          '<p>Portal berita <strong>Dataradio.id</strong> kini hadir dengan tampilan baru yang lebih cepat, modern, dan ramah SEO.</p><p>Seluruh data artikel, kategori, tag, penulis, dan gambar kini dikelola 100% di server sendiri menggunakan <strong>PostgreSQL + Prisma</strong>.</p>',
        status: ArticleStatus.PUBLISHED,
        isHeadline: true,
        isTrending: true,
        aiInsight: 'Arsitektur self-hosted memberi kontrol penuh atas data, biaya, dan kecepatan akses berita lokal Kota Depok.',
        publishedAt: new Date(),
        categoryId: daerah.id,
        authorId: author.id,
        tags: {connect: [{id: tagDepok.id}]},
      },
    })

    await prisma.article.createMany({
      data: [
        {
          title: 'Sorotan Kebijakan Nasional Terbaru Tahun Ini',
          slug: 'sorotan-kebijakan-nasional-terbaru-tahun-ini',
          excerpt: 'Rangkuman perkembangan kebijakan publik nasional yang berdampak langsung pada masyarakat daerah.',
          contentHtml: '<p>Ini adalah artikel contoh rubrik Nasional. Silakan edit atau hapus dari panel /admin.</p>',
          status: ArticleStatus.PUBLISHED,
          publishedAt: new Date(Date.now() - 3600_000),
          categoryId: nasional.id,
          authorId: author.id,
        },
        {
          title: 'Perkembangan Global yang Patut Disimak Pekan Ini',
          slug: 'perkembangan-global-yang-patut-disimak-pekan-ini',
          excerpt: 'Berita internasional pilihan redaksi dataradio.id dengan bahasa yang ringkas dan mudah dipahami.',
          contentHtml: '<p>Ini adalah artikel contoh rubrik Dunia. Silakan edit atau hapus dari panel /admin.</p>',
          status: ArticleStatus.PUBLISHED,
          publishedAt: new Date(Date.now() - 7200_000),
          categoryId: dunia.id,
          authorId: author.id,
        },
      ],
    })

    await prisma.breakingNewsItem.create({
      data: {
        text: 'Dataradio.id beralih ke platform self-hosted berbasis PostgreSQL & Prisma',
        articleId: sample.id,
        isActive: true,
        sortOrder: 1,
      },
    })

    console.log('Artikel contoh & breaking news dibuat.')
  }
}

main()
  .catch((e) => {
    console.error('Seed gagal:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
