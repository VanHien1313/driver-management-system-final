from scripts import seed_permissions, seed_sub_permissions


def main() -> None:
    seed_permissions.main()
    seed_sub_permissions.main()
    print("Seed all completed.")


if __name__ == "__main__":
    main()
