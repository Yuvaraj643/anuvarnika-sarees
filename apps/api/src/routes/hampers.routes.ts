import { Hono } from 'hono';
import { eq, asc } from 'drizzle-orm';
import { AppContext } from '../types.js';
import { getDb } from '../db.js';
import * as schema from '@anuvarnika/db';
import { CustomHamperRequestSchema, type HamperDTO } from '@anuvarnika/shared';

export const hampersRouter = new Hono<AppContext>();

export function mapHamperRow(row: typeof schema.hampers.$inferSelect, includeCosts = false): HamperDTO {
  let contents: string[] = [];
  let occasions: string[] = [];
  let bangleSizes: string[] = ['2.2', '2.4', '2.6', '2.8'];
  let variants: any[] = [];
  let images: any[] = [];

  try { contents = JSON.parse(row.contentsJson || '[]'); } catch {}
  try { occasions = JSON.parse(row.occasionsJson || '[]'); } catch {}
  try { bangleSizes = JSON.parse(row.bangleSizesJson || '["2.2","2.4","2.6","2.8"]'); } catch {}
  try { variants = JSON.parse(row.variantsJson || '[]'); } catch {}
  try { images = JSON.parse(row.imagesJson || '[]'); } catch {}

  const dto: HamperDTO = {
    id: row.id,
    title: row.title,
    slug: row.slug,
    collection: row.collection as any,
    subtitle: row.subtitle,
    description: row.description,
    contents,
    occasions,
    bangleSizes,
    packagingDetails: row.packagingDetails,
    dispatchDays: row.dispatchDays,
    basePricePaise: row.basePricePaise,
    mrpPaise: row.mrpPaise,
    stockQty: row.stockQty,
    reservedStock: row.reservedStock,
    availableStock: Math.max(0, row.stockQty - row.reservedStock),
    variants,
    images,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    displayOrder: row.displayOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };

  if (includeCosts) {
    dto.costPricePaise = row.costPricePaise;
    dto.deliveryCostPaise = row.deliveryCostPaise;
    dto.otherChargesPaise = row.otherChargesPaise;
  }

  return dto;
}

// Public: List Active Gift Hampers
hampersRouter.get('/', async (c) => {
  const db = getDb(c.env);
  const collection = c.req.query('collection')?.toLowerCase();
  const occasion = c.req.query('occasion')?.toLowerCase();

  const rows = await db.query.hampers.findMany({
    where: eq(schema.hampers.isActive, true),
    orderBy: [asc(schema.hampers.displayOrder), asc(schema.hampers.createdAt)],
  });

  let mapped = rows.map((r) => mapHamperRow(r, false));

  if (collection && collection !== 'all') {
    mapped = mapped.filter((h) => h.collection === collection);
  }

  if (occasion && occasion !== 'all') {
    mapped = mapped.filter((h) =>
      h.occasions.some((o) => o.toLowerCase() === occasion)
    );
  }

  c.header('Cache-Control', 'public, max-age=60, s-maxage=180, stale-while-revalidate=600');
  return c.json({ hampers: mapped });
});

// Public: Get Single Hamper by ID or Slug
hampersRouter.get('/:idOrSlug', async (c) => {
  const idOrSlug = c.req.param('idOrSlug');
  const db = getDb(c.env);

  let row = await db.query.hampers.findFirst({
    where: eq(schema.hampers.slug, idOrSlug),
  });
  if (!row) {
    row = await db.query.hampers.findFirst({
      where: eq(schema.hampers.id, idOrSlug),
    });
  }

  if (!row || !row.isActive) {
    return c.json({ error: 'Gift hamper not found' }, 404);
  }

  c.header('Cache-Control', 'public, max-age=60, s-maxage=180, stale-while-revalidate=600');
  return c.json({ hamper: mapHamperRow(row, false) });
});

// Public: Submit Custom Hamper Quote Request
hampersRouter.post('/custom-requests', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parsed = CustomHamperRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.errors[0]?.message || 'Invalid custom hamper request' }, 400);
  }

  const data = parsed.data;
  const user = c.get('user');
  const db = getDb(c.env);
  const now = Date.now();
  const id = `chr_${now}_${Math.random().toString(36).substring(2, 6)}`;
  const requestNumber = `CHR-${Math.floor(100000 + Math.random() * 900000)}`;

  await db.insert(schema.customHamperRequests).values({
    id,
    requestNumber,
    userId: user?.id || null,
    customerName: data.customerName.trim(),
    customerPhone: data.customerPhone.trim(),
    customerEmail: data.customerEmail.trim().toLowerCase(),
    sareeType: data.sareeType,
    sareeColor: data.sareeColor,
    sareeDesign: data.sareeDesign || null,
    banglesSelection: data.banglesSelection,
    bangleSize: data.bangleSize,
    earringsSelection: data.earringsSelection,
    accessoriesJson: JSON.stringify(data.accessories || []),
    occasion: data.occasion,
    packaging: data.packaging,
    giftMessage: data.giftMessage || null,
    preferredDeliveryDate: data.preferredDeliveryDate || null,
    status: 'new',
    createdAt: now,
    updatedAt: now,
  });

  // Notify admin bell
  const baseUrl = (c.env.APP_BASE_URL || 'https://anuvarnika-sarees.pages.dev').replace(/\/+$/, '');
  await db.insert(schema.adminNotifications).values({
    id: `notif_${now}_${Math.random().toString(36).substring(2, 6)}`,
    orderId: id,
    title: `Custom Hamper Request #${requestNumber}`,
    message: `${data.customerName} (${data.customerPhone}) requested a ${data.occasion} hamper (${data.sareeType} • ${data.packaging}).`,
    deepLink: `${baseUrl}/admin`,
    isRead: false,
    createdAt: now,
  });

  // Best-effort Telegram alert if configured
  if (c.env.TELEGRAM_BOT_TOKEN && c.env.TELEGRAM_OWNER_CHAT_ID) {
    const text = [
      `🎁 <b>New Custom Hamper Request #${requestNumber}</b>`,
      `👤 ${data.customerName} (${data.customerPhone})`,
      `🌸 <b>Saree:</b> ${data.sareeType} • ${data.sareeColor}`,
      `✨ <b>Accessories:</b> ${data.banglesSelection} (Size ${data.bangleSize}), ${data.earringsSelection}`,
      `🎀 <b>Occasion:</b> ${data.occasion} • ${data.packaging}`,
      data.preferredDeliveryDate ? `📅 <b>Target Date:</b> ${data.preferredDeliveryDate}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const sendPromise = fetch(
      `https://api.telegram.org/bot${c.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: c.env.TELEGRAM_OWNER_CHAT_ID,
          text,
          parse_mode: 'HTML',
        }),
      }
    ).catch((err) => console.error('Telegram custom hamper alert failed:', err));

    if (c.executionCtx?.waitUntil) {
      c.executionCtx.waitUntil(sendPromise);
    }
  }

  return c.json({
    success: true,
    requestId: id,
    requestNumber,
    message: 'Your custom hamper request has been received! We will confirm availability, final price, and delivery timeline shortly.',
  });
});
