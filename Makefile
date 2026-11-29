# Кожен модуль - окрема папка зі своїм Makefile. Цей файл лише передає команди туди:
#   make start        запустити останній модуль
#   make start M=01   запустити конкретний модуль
MODULES := $(sort $(wildcard [0-9][0-9]-*))
M ?= $(lastword $(MODULES))
DIR := $(firstword $(wildcard $(M) $(M)-*))

.DEFAULT_GOAL := help

help:
	@echo "Модулі: $(MODULES)"
	@echo "Команди модуля $(DIR) (інший модуль: додайте M=01):"
	@$(MAKE) --no-print-directory -C $(DIR) help

# Не даємо make шукати правило для самого Makefile
Makefile: ;

%:
	@test -n "$(DIR)" || { echo "Модуль $(M) не знайдено. Є: $(MODULES)"; exit 1; }
	@$(MAKE) --no-print-directory -C $(DIR) $@
