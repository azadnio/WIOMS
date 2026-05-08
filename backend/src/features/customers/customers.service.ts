import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomersRepository } from './repositories/customers.repository';

@Injectable()
export class CustomersService {
  constructor(private readonly customersRepository: CustomersRepository) {}

  create(createCustomerDto: CreateCustomerDto) {
    return this.customersRepository.create(createCustomerDto);
  }

  findAll() {
    return this.customersRepository.findAll();
  }

  async findOne(id: number) {
    const customer = await this.customersRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer ${id} not found`);
    }

    return customer;
  }

  async update(id: number, updateCustomerDto: UpdateCustomerDto) {
    await this.findOne(id);
    return this.customersRepository.update(id, updateCustomerDto);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.customersRepository.remove(id);
    return { deleted: true };
  }
}
