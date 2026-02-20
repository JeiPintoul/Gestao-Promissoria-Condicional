-- Adiciona flag de desbloqueio manual para evitar re-bloqueio automático
-- Quando um gerente/proprietário desbloqueia manualmente um cliente, essa flag é setada
-- e o sistema não deve re-bloquear automaticamente esse cliente até que ocorra um evento
-- que justifique o bloqueio (pagamento que resolva a situação ou novo débito que piore)

ALTER TABLE clientes ADD COLUMN desbloqueio_manual BOOLEAN NOT NULL DEFAULT FALSE;
