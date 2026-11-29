-- 1. Trigger Function: Deduct stock & record 'KELUAR' log when loan_details inserted
CREATE OR REPLACE FUNCTION fn_reduce_stock_on_borrow()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE items
    SET available_stock = available_stock - NEW.quantity
    WHERE item_id = NEW.item_id;

    INSERT INTO inventory_logs (item_id, loan_id, change_type, qty_changed)
    VALUES (NEW.item_id, NEW.loan_id, 'KELUAR', NEW.quantity);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_reduce_stock
AFTER INSERT ON loan_details
FOR EACH ROW
EXECUTE FUNCTION fn_reduce_stock_on_borrow();

-- 2. Trigger Function: Restore stock & record 'MASUK' log when loan is returned or rejected
-- Guarded so stock is only restored once when transitioning from an active/pending state
CREATE OR REPLACE FUNCTION fn_restore_stock_on_return()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IN ('Menunggu', 'Dipinjam', 'Terlambat')
       AND NEW.status IN ('Dikembalikan', 'Ditolak') THEN
        UPDATE items i
        SET available_stock = i.available_stock + ld.quantity
        FROM loan_details ld
        WHERE ld.loan_id = NEW.loan_id
          AND i.item_id = ld.item_id;

        INSERT INTO inventory_logs (item_id, loan_id, change_type, qty_changed)
        SELECT item_id, NEW.loan_id, 'MASUK', quantity
        FROM loan_details
        WHERE loan_id = NEW.loan_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_restore_stock
AFTER UPDATE OF status ON loans
FOR EACH ROW
EXECUTE FUNCTION fn_restore_stock_on_return();

-- Index 1: Speeds up catalog item search by name on the frontend
CREATE INDEX idx_items_name ON items (item_name);

-- Index 2: Speeds up admin filtering for active ('Dipinjam') and overdue ('Terlambat') loans
CREATE INDEX idx_loans_status_due ON loans (status, due_date);

-- Index 3: Speeds up fetching a specific member's loan history and user-loan JOINs
CREATE INDEX idx_loans_user_id ON loans (user_id);

-- Index 4: Speeds up stock audit log lookups per item
CREATE INDEX idx_inventory_logs_item_id ON inventory_logs (item_id);