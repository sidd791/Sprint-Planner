.PHONY: up down logs migrate test lint install generate build clean

# Start postgres and the Next.js app in containers
up:
	docker-compose up --build -d

# Stop containers and destroy volumes
down:
	docker-compose down -v

# Stream container logs
logs:
	docker-compose logs -f

# Run Prisma migrations inside the app container
migrate:
	docker-compose exec app npm run db:migrate

# Run tests inside the container
test:
	docker-compose exec app npm run test

# Run ESLint and Prettier inside the container
lint:
	docker-compose exec app npm run lint

# Generate Prisma client locally
generate:
	npx prisma generate

# Local dependencies installer
install:
	npm install --legacy-peer-deps

# Local production builds
build:
	npm run build

# Clean up dev artifacts
clean:
	rm -rf .next node_modules package-lock.json
