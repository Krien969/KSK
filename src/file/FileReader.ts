export class FileReader {
	public static CONFIG_PATH = "plugins/KSK/config.json";
	public static JSON_CONFIG: JsonConfigFile;
	public static configs: Map<string, any> = new Map();

	public static init(){
		if (file.getFilesList("./plugins/KSK/").indexOf("config.json") == -1){
			colorLog("red", "config.json不存在，请手动创建并重启服务端！");
			return false;
		}
		this.JSON_CONFIG = new JsonConfigFile(FileReader.CONFIG_PATH);

		this.configs.set("server_master", this.JSON_CONFIG.init("server_master", "默认服主名称"));
		this.configs.set("server_name", this.JSON_CONFIG.init("server_name", "默认服务器名"));
		this.configs.set("give_clock_when_first_join", this.JSON_CONFIG.init("give_clock_when_first_join", true));
		this.configs.set("open_obsidian_elevator", this.JSON_CONFIG.init("open_obsidian_elevator", true));
		this.configs.set("obsidian_elevator_A", this.JSON_CONFIG.init("obsidian_elevator_A", "minecraft:end_stone"));
		this.configs.set("obsidian_elevator_B", this.JSON_CONFIG.init("obsidian_elevator_B", "minecraft:stone_bricks"));
		this.configs.set("obsidian_elevator_C", this.JSON_CONFIG.init("obsidian_elevator_C", "minecraft:obsidian"));
		this.configs.set("obsidian_elevator_scope", this.JSON_CONFIG.init("obsidian_elevator_scope", 30));
		this.configs.set("open_box_shop", this.JSON_CONFIG.init("open_box_shop", true));
		this.configs.set("box_shop_max_item", this.JSON_CONFIG.init("box_shop_max_item", 20));
		this.configs.set("box_shop_max_price", this.JSON_CONFIG.init("box_shop_max_price", 9999));
		this.configs.set("box_shop_min_price", this.JSON_CONFIG.init("box_shop_min_price", 100));

		return true;
	}
}
