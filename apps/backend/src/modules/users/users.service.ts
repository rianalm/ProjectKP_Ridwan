import bcrypt from 'bcryptjs';
import prisma from '../../config/database';
import { CreateUserDto, UpdateUserDto } from './users.schema';

const SALT_ROUNDS = 12;

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

export class UsersService {
  async findAll() {
    return prisma.user.findMany({ select: userSelect, orderBy: { createdAt: 'desc' } });
  }

  async findById(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new Error('User not found');
    return user;
  }

  async create(dto: CreateUserDto) {
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    return prisma.user.create({
      data: { name: dto.name, email: dto.email, passwordHash, role: dto.role },
      select: userSelect,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    const data: Record<string, unknown> = { ...dto };

    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
      delete data.password;
    }

    return prisma.user.update({ where: { id }, data, select: userSelect });
  }

  async delete(id: string) {
    return prisma.user.update({ where: { id }, data: { isActive: false }, select: userSelect });
  }
}

export const usersService = new UsersService();
