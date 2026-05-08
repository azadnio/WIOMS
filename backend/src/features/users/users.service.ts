import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersRepository } from './repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async create(createUserDto: CreateUserDto) {
    const existing = await this.usersRepository.findByEmail(
      createUserDto.email,
    );
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

    return this.usersRepository.create({
      email: createUserDto.email,
      passwordHash,
      name: createUserDto.name,
      role: createUserDto.role ?? 'staff',
    });
  }

  findAll() {
    return this.usersRepository.findAll();
  }

  async findOne(id: number) {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return user;
  }

  findByEmail(email: string) {
    return this.usersRepository.findByEmail(email);
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    const payload: {
      email?: string;
      passwordHash?: string;
      name?: string;
      role?: string;
    } = {};

    if (updateUserDto.email) payload.email = updateUserDto.email;
    if (updateUserDto.name) payload.name = updateUserDto.name;
    if (updateUserDto.role) payload.role = updateUserDto.role;
    if (updateUserDto.password) {
      payload.passwordHash = await bcrypt.hash(updateUserDto.password, 10);
    }

    return this.usersRepository.update(id, payload);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.usersRepository.remove(id);
    return { deleted: true };
  }
}
