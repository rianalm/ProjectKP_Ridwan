import prisma from '../../config/database';

export class SettingsService {
  async findAll() {
    return prisma.setting.findMany({ orderBy: { key: 'asc' } });
  }

  async upsert(key: string, value: string, label: string) {
    return prisma.setting.upsert({
      where: { key },
      update: { value, label },
      create: { key, value, label },
    });
  }

  async get(key: string) {
    return prisma.setting.findUnique({ where: { key } });
  }

  async updateMany(settings: { key: string; value: string; label: string }[]) {
    return prisma.$transaction(
      settings.map((s) =>
        prisma.setting.upsert({
          where: { key: s.key },
          update: { value: s.value },
          create: { key: s.key, value: s.value, label: s.label },
        }),
      ),
    );
  }
}

export const settingsService = new SettingsService();
