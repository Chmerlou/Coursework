-- Триггеры каскадных изменений FishFleet
-- Выполнить после применения миграций Prisma

-- 1) Запрет удаления катера при наличии открытых рейсов
CREATE OR REPLACE FUNCTION tg_vessel_delete_check_fn()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM trips WHERE vessel_id = OLD.id AND status = 'active') THEN
    RAISE EXCEPTION 'TRIGGER: Невозможно удалить катер: имеются открытые рейсы. Сначала закройте все активные рейсы';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_vessel_delete_check ON vessels;
CREATE TRIGGER tg_vessel_delete_check
  BEFORE DELETE ON vessels
  FOR EACH ROW EXECUTE FUNCTION tg_vessel_delete_check_fn();

-- 2) Автоматический перевод катера в at_sea при создании рейса со статусом active
CREATE OR REPLACE FUNCTION tg_trip_open_set_status_fn()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'active' THEN
    UPDATE vessels SET status = 'at_sea', updated_at = NOW() WHERE id = NEW.vessel_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_trip_open_set_status ON trips;
CREATE TRIGGER tg_trip_open_set_status
  AFTER INSERT ON trips
  FOR EACH ROW EXECUTE FUNCTION tg_trip_open_set_status_fn();

-- 3) Автоматический возврат катера в порт при закрытии рейса
CREATE OR REPLACE FUNCTION tg_trip_close_set_status_fn()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'active' AND NEW.status = 'completed' THEN
    UPDATE vessels SET status = 'in_port', updated_at = NOW() WHERE id = NEW.vessel_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_trip_close_set_status ON trips;
CREATE TRIGGER tg_trip_close_set_status
  AFTER UPDATE OF status ON trips
  FOR EACH ROW EXECUTE FUNCTION tg_trip_close_set_status_fn();

-- 4) Проверка корректности дат посещения банок
CREATE OR REPLACE FUNCTION tg_bank_visit_dates_check_fn()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.departure_date IS NOT NULL AND NEW.arrival_date > NEW.departure_date THEN
    RAISE EXCEPTION 'TRIGGER: Дата прихода не может быть позже даты отплытия';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tg_bank_visit_dates_check ON bank_visits;
CREATE TRIGGER tg_bank_visit_dates_check
  BEFORE INSERT OR UPDATE ON bank_visits
  FOR EACH ROW EXECUTE FUNCTION tg_bank_visit_dates_check_fn();

-- 5) Обновление updated_at для catches (для аудита изменений уловов)
CREATE OR REPLACE FUNCTION tg_set_updated_at_fn()
RETURNS TRIGGER AS $$
BEGIN
  NEW.created_at = COALESCE(NEW.created_at, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
