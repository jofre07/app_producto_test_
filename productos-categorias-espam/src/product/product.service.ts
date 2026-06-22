import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
//import { Injectable } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from 'src/category/entities/category.entity';

@Injectable()
export class ProductService {

  constructor(

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

  ) { }

  async create(createProductDto: CreateProductDto): Promise<Product> {

    const name = createProductDto.name.trim().toLowerCase();

    const exists = await this.productRepository.findOneBy({ name });
    if (exists) {
      throw new ConflictException('This product already exists');
    }

    const category = await this.categoryRepository.findOne({
      where: { id: createProductDto.categoryId }
    });

    if (!category) {
      throw new NotFoundException('No category was found');
    }

    const product = this.productRepository.create({
      ...createProductDto,
      name,
      category,
    });

    return this.productRepository.save(product);
  }

  findAll(): Promise<Product[]> {
    return this.productRepository.find({
      relations: {
        category: true,
      },
    });
  }

  async findOne(id: string): Promise<Product> {

    const product = await this.productRepository.findOne({
      where: { id },
      relations: {
        category: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    if (
      updateProductDto.name && updateProductDto.name !== product.name
    ) {
      const duplicate = await this.productRepository.findOneBy({
        name: updateProductDto.name
      });
      if (duplicate) {
        throw new ConflictException('The product already exists');
      }
    }

    let category = product.category;

    if (updateProductDto.categoryId) {
      const existCategory = await this.categoryRepository.findOne({
        where: { id: updateProductDto.categoryId }
      });

      if (!existCategory) {
        throw new NotFoundException('Category not found');
      }
      category = existCategory;
    }

    Object.assign(product, updateProductDto);

    product.category = category;

    return this.productRepository.save(product);
  }

  async remove(id: string): Promise<void> {

    const product = await this.findOne(id);

    await this.productRepository.remove(product);
  }
}