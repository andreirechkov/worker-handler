# Worker Handler

## Run
```bash
cp .env.sample .env
make up        # start db + worker
make scale     # scale worker (default 3)
make logs      # show worker logs
make down      # stop stack
make up-db     # start db only
```
