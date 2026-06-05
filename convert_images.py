import os
from PIL import Image

def convert_to_webp(directory):
    print(f"Starting conversion in: {directory}")
    converted_count = 0
    errors_count = 0

    for root, dirs, files in os.walk(directory):
        for file in files:
            ext = os.path.splitext(file)[1].lower()
            if ext in ['.png', '.jpg', '.jpeg']:
                original_path = os.path.join(root, file)
                base_name = os.path.splitext(file)[0]
                webp_path = os.path.join(root, f"{base_name}.webp")

                try:
                    print(f"Converting: {original_path} -> {webp_path}")
                    with Image.open(original_path) as img:
                        # Pillow automatically preserves transparency for RGBA PNGs saved as WEBP
                        img.save(webp_path, "WEBP", quality=80)
                    
                    # Delete original file
                    os.remove(original_path)
                    print(f"Deleted original: {original_path}")
                    converted_count += 1
                except Exception as e:
                    print(f"Error converting {original_path}: {e}")
                    errors_count += 1

    print(f"\nFinished! Converted: {converted_count} files, Errors: {errors_count} files.")

if __name__ == "__main__":
    public_dir = os.path.join(os.path.dirname(__file__), "public")
    convert_to_webp(public_dir)
