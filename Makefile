.PHONY: up down build logs scale ps up-db

up:
	docker compose up -d --build

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f worker

scale:
	docker compose up -d --scale worker=3

ps:
	docker compose ps

up-db:
	docker compose up -d --build db
