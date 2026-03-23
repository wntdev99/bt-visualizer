.PHONY: install dev frontend backend clean

install: install-frontend install-backend

install-frontend:
	cd frontend && npm install

install-backend:
	cd backend && pip3 install -r requirements.txt

dev:
	@echo "Starting frontend and backend..."
	@make frontend & make backend & wait

frontend:
	cd frontend && npm run dev

backend:
	cd backend/src && python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

clean:
	rm -rf frontend/node_modules frontend/dist
	find backend -type d -name __pycache__ -exec rm -rf {} +
