.PHONY: dev build start seed detect test clean

# Development
dev:
	npm run dev

# Production
build:
	npm run build

start:
	npm start

# Demo operations
seed:
	curl -X POST 'http://localhost:5000/api/seed-demo'

detect:
	curl -X POST 'http://localhost:5000/api/detect/daily?date=2025-09-26'

# Testing
test:
	npm test

# Utilities
clean:
	rm -rf node_modules dist
	npm install

# Check status
status:
	curl -s 'http://localhost:5000/api/stats/data' | jq .
	curl -s 'http://localhost:5000/api/stats/anomalies' | jq .

# Quick demo workflow
demo: seed detect
	@echo "Demo data loaded and detection run!"
	@echo "Visit http://localhost:5000/anomalies to view results"

# Help
help:
	@echo "Available commands:"
	@echo "  dev     - Start development server"
	@echo "  build   - Build for production"
	@echo "  start   - Start production server"
	@echo "  seed    - Load demo data"
	@echo "  detect  - Run anomaly detection"
	@echo "  demo    - Run full demo (seed + detect)"
	@echo "  test    - Run tests"
	@echo "  status  - Check system status"
	@echo "  clean   - Clean and reinstall dependencies"
