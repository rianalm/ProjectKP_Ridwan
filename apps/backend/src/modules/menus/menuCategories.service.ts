import prisma from '../../config/database';
import { CreateMenuCategoryDto, UpdateMenuCategoryDto } from './menus.schema';

export class MenuCategoriesService {
  async findAll(onlyActive = false) {
    return prisma.menuCategory.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: { displayOrder: 'asc' },
      include: {
        _count: { select: { menus: true } },
      },
    });
  }

  async findById(id: string) {
    const cat = await prisma.menuCategory.findUnique({
      where: { id },
      include: { menus: { where: { isAvailable: true } } },
    });
    if (!cat) throw new Error('Category not found');
    return cat;
  }

  async create(dto: CreateMenuCategoryDto) {
    return prisma.menuCategory.create({ data: dto });
  }

  async update(id: string, dto: UpdateMenuCategoryDto) {
    return prisma.menuCategory.update({ where: { id }, data: dto });
  }

  async delete(id: string) {
    // Soft check — prevent deleting if it has menus
    const count = await prisma.menu.count({ where: { categoryId: id } });
    if (count > 0) throw new Error('Cannot delete category that has menu items');
    return prisma.menuCategory.delete({ where: { id } });
  }
}

export const menuCategoriesService = new MenuCategoriesService();
