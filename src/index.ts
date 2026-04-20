import { Elysia, t } from 'elysia';
import { PrismaClient } from '@prisma/client';

// สร้าง instance ของ Prisma (ไม่ต้องใส่ config ในนี้แล้ว)
const prisma = new PrismaClient();

const app = new Elysia()
  // ---------------------------------------------------------
  // Lab 1: GET /inventory (Read) & Low Stock Challenge
  // ---------------------------------------------------------
  .get('/inventory', async ({ query }) => {
    const isLowStock = query.low_stock === 'true';
    return await prisma.product.findMany({
      where: isLowStock ? { quantity: { lte: 10 } } : {},
      orderBy: { name: 'asc' }
    });
  }, {
    query: t.Object({ 
      low_stock: t.Optional(t.String()) 
    })
  })

  // ---------------------------------------------------------
  // Lab 2: POST /inventory (Create) & Validation Challenge
  // ---------------------------------------------------------
  .post('/inventory', async ({ body, set }) => {
    try {
      const product = await prisma.product.create({ data: body });
      set.status = 201;
      return product;
    } catch (error) {
      set.status = 400;
      return { error: "รหัส SKU อาจจะซ้ำกัน หรือข้อมูลไม่ถูกต้อง" };
    }
  }, {
    body: t.Object({
      name: t.String({ minLength: 1 }),
      sku: t.String({ minLength: 1 }),
      zone: t.String({ minLength: 1 }),
      quantity: t.Optional(t.Numeric({ default: 0 }))
    })
  })

  // ---------------------------------------------------------
  // Lab 3: PATCH /inventory/:id/adjust (Update)
  // ---------------------------------------------------------
  .patch('/inventory/:id/adjust', async ({ params: { id }, body, set }) => {
    try {
      return await prisma.product.update({
        where: { id },
        data: { 
          quantity: { increment: body.change } 
        }
      });
    } catch {
      set.status = 404;
      return { error: "ไม่พบสินค้าที่ต้องการอัปเดต" };
    }
  }, {
    body: t.Object({ 
      change: t.Number() 
    })
  })

  // ---------------------------------------------------------
  // Lab 4: DELETE /inventory/:id (Delete) & Quantity Check
  // ---------------------------------------------------------
  .delete('/inventory/:id', async ({ params: { id }, set }) => {
    const product = await prisma.product.findUnique({ where: { id } });
    
    if (!product) {
      set.status = 404;
      return { error: "ไม่พบสินค้า" };
    }
    
    if (product.quantity > 0) {
      set.status = 400;
      return { error: "ไม่สามารถลบสินค้าที่ยังมีอยู่ในสต็อกได้" };
    }
    
    await prisma.product.delete({ where: { id } });
    return { message: "ลบรายการสินค้าเรียบร้อยแล้ว" };
  })

  .listen(3000);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);