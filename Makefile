.PHONY: help install dev up down clean test lint build deploy

help:
	@echo "Available commands:"
	@echo "  make install    - Install all dependencies"
	@echo "  make dev        - Start development environment"
	@echo "  make up         - Start all services with Docker Compose"
	@echo "  make down       - Stop all services"
	@echo "  make clean      - Clean all generated files and dependencies"
	@echo "  make test       - Run all tests"
	@echo "  make lint       - Run linters"
	@echo "  make build      - Build production images"
	@echo "  make deploy     - Deploy to production"

install:
	cd backend && npm install
	cd frontend && npm install

dev:
	docker-compose up -d postgres redis minio
	cd backend && npm run start:dev &
	cd frontend && npm run dev

up:
	docker-compose up -d

down:
	docker-compose down

clean:
	docker-compose down -v
	rm -rf backend/node_modules backend/dist
	rm -rf frontend/node_modules frontend/dist
	docker system prune -f

test:
	cd backend && npm test
	cd frontend && npm test

lint:
	cd backend && npm run lint
	cd frontend && npm run lint

build:
	docker-compose build

deploy:
	docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

logs:
	docker-compose logs -f

db-migrate:
	cd backend && npx prisma migrate dev

db-seed:
	cd backend && npx prisma db seed

db-reset:
	cd backend && npx prisma migrate reset