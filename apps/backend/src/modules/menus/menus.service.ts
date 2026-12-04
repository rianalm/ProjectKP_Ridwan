import prisma from '../../config/database';
import { CreateMenuDto, UpdateMenuDto } from './menus.schema';

export class MenusService {
  /**
   * Returns all available menus grouped by category.
   * Used by both customer app and POS.
   * @param onlyAvailable - if true, filters out unavailable items (default: false for admin)
   */
  async findAll(onlyAvailable = false) {
    return prisma.menu.findMany({
      where: onlyAvailable ? { isAvailable: true } : undefined,
      include: {
        category: { select: { id: true, name: true, displayOrder: true } },
      },
      orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
    });
  }

  async findById(id: string) {
    const menu = await prisma.menu.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!menu) throw new Error('Menu item not found');
    return menu;
  }

  async create(dto: CreateMenuDto, imageUrl?: string) {
    return prisma.menu.create({
      data: {
        ...dto,
        price: dto.price,
        imageUrl: imageUrl ?? null,
      },
      include: { category: true },
    });
  }

  async update(id: string, dto: UpdateMenuDto, imageUrl?: string) {
    const data: Record<string, unknown> = { ...dto };
    if (imageUrl !== undefined) data.imageUrl = imageUrl;

    return prisma.menu.update({
      where: { id },
      data,
      include: { category: true },
    });
  }

  async delete(id: string) {
    return prisma.menu.delete({ where: { id } });
  }
}

export const menusService = new MenusService();
