/// <reference types="@levimc-lse/types" />
// plugins/KSK
import { FileReader } from "./file/FileReader";
import {PlayerJoinDatabase} from "./database/PlayerJoinDatabase";
import {ObsidianElevator} from "./expansion/ObsidianElevator";
import {BoxShopDatabase} from "./database/BoxShopDatabase";
import {BoxShop} from "./expansion/BoxShop";

if (FileReader.init()) {

	colorLog("green", "FileReader类初始化成功");

	// 获取配置
	const open_obsidian_elevator = FileReader.configs.get("open_obsidian_elevator");
	const server_name = FileReader.configs.get("server_name");
	const open_box_shop = FileReader.configs.get("open_box_shop");

	// 初始化玩家加入记录数据库
	PlayerJoinDatabase.init();

	// 可选加载拓展功能
	if (open_obsidian_elevator) ObsidianElevator.init(); // 黑曜石电梯
	if (open_box_shop) { // 箱子商店
		BoxShopDatabase.init();
		BoxShop.init();
	}

	// 注册 /clock
	const giveClockCommand = mc.newCommand("clock", "获取一个钟", PermType.Any);
	if (!giveClockCommand.overload([])){
		colorLog("red", "/clock 指令重载失败");
	}
	giveClockCommand.setCallback((cmd, origin,output, res) => {
		const player = origin.player;
		if (!player){
			colorLog("red", "clock命令只能被玩家执行");
			return;
		}
		player.giveItem(mc.newItem("minecraft:clock", 1)!);
		player.refreshItems();
	});
	if (!giveClockCommand.setup()){
		colorLog("red", "/clock 指令装载失败");
	} else {
		colorLog("green", "/clock 指令已装载");
	}

	// 监听玩家进入
	mc.listen("onJoin", (player) => {
		mc.getOnlinePlayers().forEach(p => {
			p.sendToast(`${player.realName} 加入服务器`, `欢迎游玩${Format.Blue}${server_name}${Format.Clear}!`);
		});

		if (PlayerJoinDatabase.playerHasJoined(player.realName)) return;
		if (FileReader.configs.get("give_clock_when_first_join")){
			player.giveItem(mc.newItem("minecraft:clock", 1)!);
			player.refreshItems();
			PlayerJoinDatabase.recordPlayer(player.realName);
			player.sendText(`${Format.Green}右键/使用钟打开菜单，如若丢失可使用 /clock 重新获取${Format.Clear}`, TextMessageType.tip);
		}
	});

} else {
	colorLog("red", "FileReader类初始化失败，请检查并重启服务器，否则无法使用KSK插件");
}