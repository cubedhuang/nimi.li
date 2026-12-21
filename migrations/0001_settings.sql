CREATE TABLE settings_counts (
    day TEXT NOT NULL,
    setting TEXT NOT NULL,
    option_value TEXT NOT NULL,
    visits INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (day, setting, option_value)
);
